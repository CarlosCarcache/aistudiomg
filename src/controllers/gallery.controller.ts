// Controller: galería de imágenes (privada, por cliente y portafolio público).
import { supabase } from "@/integrations/supabase/client";
import { sharedOrderSchema } from "@/lib/shared-order";
import type {
  GalleryImage,
  GalleryShare,
  NewGalleryImage,
  SharedQuote,
  UpdateGalleryImage,
} from "@/models/types";

const BUCKET = "gallery";
const SIGNED_URL_TTL = 120; // enlaces cortos: un acceso retirado deja de servir enseguida

export const galleryController = {
  async list(): Promise<GalleryImage[]> {
    const { data, error } = await supabase
      .from("gallery_images")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  },

  async listPortfolio(): Promise<GalleryImage[]> {
    const { data, error } = await supabase
      .from("gallery_images")
      .select("*")
      .eq("is_portfolio", true)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  },

  async create(input: NewGalleryImage): Promise<GalleryImage> {
    const { data, error } = await supabase.from("gallery_images").insert(input).select().single();
    if (error) throw error;
    return data;
  },

  async update(id: string, input: UpdateGalleryImage): Promise<GalleryImage> {
    const { data, error } = await supabase
      .from("gallery_images")
      .update(input)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async remove(id: string) {
    const { error } = await supabase.from("gallery_images").delete().eq("id", id);
    if (error) throw error;
  },

  // Sube un archivo al almacén privado y devuelve la ruta guardada.
  async upload(userId: string, file: File): Promise<string> {
    const ext = (file.name.split(".").pop() || "png").toLowerCase();
    const path = `${userId}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
      upsert: false,
      contentType: file.type || undefined,
    });
    if (error) throw error;
    return path;
  },

  // Convierte una ruta del almacén en una URL visible (las URLs externas pasan igual).
  async resolveUrl(value: string): Promise<string> {
    if (/^(https?:|data:|blob:)/.test(value)) return value;
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(value, SIGNED_URL_TTL);
    if (error || !data) return "";
    return data.signedUrl;
  },

  async resolveMany(images: GalleryImage[]): Promise<Record<string, string>> {
    const entries = await Promise.all(
      images.map(async (img) => [img.id, await this.resolveUrl(img.image_url)] as const),
    );
    return Object.fromEntries(entries);
  },

  // Enlaces seguros por cliente.
  async listShares(): Promise<GalleryShare[]> {
    const { data, error } = await supabase
      .from("gallery_shares")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  },

  async createShare(
    userId: string,
    clientId: string,
    categoryId: string | null = null,
    isCategoryScoped = false,
  ): Promise<GalleryShare> {
    const { data, error } = await supabase
      .from("gallery_shares")
      .insert({
        user_id: userId,
        client_id: clientId,
        category_id: categoryId,
        is_category_scoped: isCategoryScoped,
      })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async removeShare(id: string) {
    const { error } = await supabase.from("gallery_shares").delete().eq("id", id);
    if (error) throw error;
  },

  // Enlace seguro: lectura pública de las imágenes de un cliente vía token.
  async listShared(token: string): Promise<GalleryImage[]> {
    const { data, error } = await supabase.rpc("get_shared_gallery", {
      _token: token,
    });
    if (error) throw new Error("No se pudo cargar la galería compartida");
    return data ?? [];
  },

  // Enlace seguro: el cliente envía un pedido con las imágenes seleccionadas.
  async submitSharedOrder(
    token: string,
    input: { name: string; phone: string; notes: string; imageIds: string[] },
  ): Promise<void> {
    input = sharedOrderSchema.parse(input);
    const { error } = await supabase.rpc("create_shared_gallery_order_quote", {
      _token: token,
      _client_name: input.name,
      _phone: input.phone,
      _notes: input.notes,
      _image_ids: input.imageIds,
    });
    if (error) throw new Error("No se pudo enviar la solicitud de cotización");
  },

  async listSharedQuotes(token: string): Promise<SharedQuote[]> {
    const { data, error } = await supabase.rpc("get_shared_quotes", {
      _token: token,
    });
    if (error) throw new Error("No se pudieron cargar las cotizaciones");
    return data ?? [];
  },

  async respondToSharedQuote(token: string, orderId: string, accept: boolean): Promise<void> {
    const { error } = await supabase.rpc("respond_to_shared_quote", {
      _token: token,
      _order_id: orderId,
      _accept: accept,
    });
    if (error) throw new Error("No se pudo responder a la cotización");
  },
};

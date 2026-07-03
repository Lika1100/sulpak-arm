import { notFound } from "next/navigation";
import { ProductNav } from "@/components/product/ProductNav";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";
import { getProduct } from "@/lib/mock-data";

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = getProduct(id);
  if (!product) notFound();

  return (
    <div className="flex h-full">
      <ProductNav activeProductId={id} />
      <ProductDetailClient product={product} />
    </div>
  );
}

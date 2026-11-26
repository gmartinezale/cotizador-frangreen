import { connectDB } from "@/lib/mongo";
import { verifySession } from "@/lib/dal";
import Quoter from "@/models/quoter";
import QuoterPDFView from "@/components/template/Quoter/QuoterPDFView";
import { notFound } from "next/navigation";

interface ViewQuoterPageProps {
  params: Promise<{ slug: string }>;
}

export default async function ViewQuoterPage({ params }: ViewQuoterPageProps) {
  // The proxy already redirects without a session; this page reads Mongoose
  // directly, so it checks again instead of relying only on the matcher.
  await verifySession();

  const { slug } = await params;

  // Parse slug: "cotizacion-1001" → 1001
  const match = slug.match(/^cotizacion-(\d+)$/);
  if (!match) {
    notFound();
  }

  const quoterNumber = parseInt(match[1], 10);

  await connectDB();

  const quoter = await Quoter.findOne({ quoterNumber })
    .populate("products.product", "name types")
    .lean();

  if (!quoter) {
    notFound();
  }

  // Serialize the data
  const quoterData = JSON.parse(JSON.stringify(quoter));

  return <QuoterPDFView quoter={quoterData} />;
}

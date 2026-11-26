import { connectDB } from "@/lib/mongo";
import Quoter from "@/models/quoter";
import { getSession } from "@/lib/dal";
import { safeErrorLog, unauthorizedResponse } from "@/lib/security";
import { NextRequest } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ quoterNumber: string }> },
) {
  try {
    // The proxy matcher excludes /api, so this handler checks the session itself.
    const session = await getSession();
    if (!session) return unauthorizedResponse();

    const { quoterNumber } = await params;
    const number = parseInt(quoterNumber, 10);

    if (isNaN(number)) {
      return new Response(
        JSON.stringify({ success: false, message: "Número inválido" }),
        {
          status: 400,
        },
      );
    }

    await connectDB();

    const quoter = await Quoter.findOne({ quoterNumber: number })
      .populate("products.product", "name")
      .lean();

    if (!quoter) {
      return new Response(
        JSON.stringify({ success: false, message: "Cotización no encontrada" }),
        {
          status: 404,
        },
      );
    }

    return Response.json({ success: true, quoter });
  } catch (error) {
    safeErrorLog("Error getting quoter by number", error);
    return new Response(JSON.stringify({ success: false }), {
      status: 500,
    });
  }
}

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const membership = await prisma.membership.findFirst({
      where: { userId: session.user.id },
      select: { organizationId: true },
    });

    if (!membership) {
      return NextResponse.json({ error: "No organization found" }, { status: 403 });
    }

    const { id } = await params;
    const result = await prisma.$transaction(async (tx) => {
      const shipment = await tx.erpShipment.findFirst({
        where: {
          id,
          organizationId: membership.organizationId,
          status: "DRAFT",
        },
        include: {
          lines: {
            include: {
              item: true,
              lot: true,
            },
          },
          salesOrder: true,
        },
      });

      if (!shipment) {
        throw new Error("Shipment not found or already posted");
      }

      // Create ledger entries for each line
      for (const line of shipment.lines) {
        await tx.erpInventoryLedger.create({
          data: {
            organizationId: membership.organizationId,
            itemId: line.itemId,
            lotId: line.lotId,
            warehouseId: shipment.warehouseId,
            transactionType: "ISSUE",
            quantityDelta: -line.quantity,
            unitCost: line.unitCost,
            totalValue: -line.quantity * line.unitCost,
            sourceType: "SHIPMENT",
            sourceId: shipment.id,
            userId: session.user.id,
          },
        });

        // Update stock balance
        await tx.erpStockBalance.updateMany({
          where: {
            organizationId: membership.organizationId,
            itemId: line.itemId,
            lotId: line.lotId,
            warehouseId: shipment.warehouseId,
          },
          data: {
            quantity: {
              decrement: line.quantity,
            },
          },
        });
      }

      // Create AR Invoice
      const totalAmount = shipment.lines.reduce(
        (sum, line) => sum + line.unitCost * line.quantity,
        0
      );

      await tx.erpARInvoice.create({
        data: {
          organizationId: membership.organizationId,
          customerId: shipment.salesOrder.customerId,
          customerName: shipment.salesOrder.customerName,
          shipmentId: shipment.id,
          invoiceNumber: `INV-${shipment.id.slice(-8)}`,
          invoiceDate: shipment.shipDate,
          dueDate: new Date(shipment.shipDate.getTime() + 30 * 24 * 60 * 60 * 1000),
          totalAmount,
          paidAmount: 0,
          status: "OPEN",
        },
      });

      // Update shipment status
      await tx.erpShipment.update({
        where: { id },
        data: { 
          status: "POSTED",
          postedAt: new Date(),
          postedBy: session.user.id,
        },
      });

      // Update SO status
      await tx.erpSalesOrder.update({
        where: { id: shipment.salesOrderId },
        data: { status: "SHIPPED" },
      });

      return { success: true, shipment };
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("[SHIPMENT_POST]", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to post shipment" },
      { status: 500 }
    );
  }
}

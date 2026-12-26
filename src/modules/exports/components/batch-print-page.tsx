"use client";

import { useState } from "react";
import { Printer } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useQueries } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { exportsService } from "../services/exports.service";
import {
  SingleInvoicePrintView,
  STORE_NAME,
  STORE_PHONE_1,
  STORE_PHONE_2,
} from "./print-export-page";
import { BrandLogo } from "@/components/brand-logo";
import { formatDateTime, formatVnd } from "@/lib/format";
import type { ExportInvoice } from "../types/export";

function MergedInvoicesPrintView({
  invoices,
  includePrice,
}: {
  invoices: ExportInvoice[];
  includePrice: boolean;
}) {
  const totalQuantity = invoices.reduce(
    (sum, inv) => sum + inv.items.reduce((s, it) => s + it.exportQuantity, 0),
    0
  );
  const totalShippingFee = invoices.reduce((sum, inv) => sum + (inv.shippingFee || 0), 0);
  const totalGoodsAmount = invoices.reduce(
    (sum, inv) => sum + (inv.totalAmount - (inv.shippingFee || 0)),
    0
  );
  const grandTotalAmount = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const totalPaidAmount = invoices.reduce((sum, inv) => sum + (inv.paidAmount || 0), 0);
  const combinedNewDebt = invoices.reduce(
    (sum, inv) => sum + (inv.outstandingAmount || 0),
    0
  );

  // Kiểm tra nếu tất cả phiếu cùng một khách hàng
  const firstCustomerId = invoices[0]?.customerId || null;
  const firstCustomerName = invoices[0]?.customerName?.trim();
  const isSameCustomer = invoices.every((inv) =>
    firstCustomerId
      ? inv.customerId === firstCustomerId
      : (inv.customerName?.trim() || "") === (firstCustomerName || "")
  );
  const commonCustomer = isSameCustomer && invoices[0] ? invoices[0] : null;
  const hasLinkedCustomer = Boolean(isSameCustomer && firstCustomerId && commonCustomer);
  const customerTotalDebt = hasLinkedCustomer
    ? (commonCustomer?.customerTotalDebt ?? combinedNewDebt)
    : combinedNewDebt;
  const previousDebt = hasLinkedCustomer
    ? Math.max(0, customerTotalDebt - combinedNewDebt)
    : 0;
  const advanceAmount = hasLinkedCustomer ? (commonCustomer?.customerAdvanceAmount ?? 0) : 0;
  const printTime = formatDateTime(new Date());

  return (
    <div className="invoice-sheet bg-white text-black font-sans text-xs leading-snug">
      {/* 1. HEADER DÙNG CHUNG 1 LẦN DUY NHẤT */}
      <header className="flex items-center gap-3 pb-2 border-b border-black/40">
        <div className="shrink-0">
          <BrandLogo size={46} />
        </div>
        <div className="flex-1 text-center pr-10">
          <p className="text-sm font-bold uppercase tracking-wider">{STORE_NAME}</p>
          <p className="mt-0.5 text-[11px] font-medium text-gray-800">
            SĐT / Hotline: <strong>{STORE_PHONE_1}</strong> – <strong>{STORE_PHONE_2}</strong>
          </p>
        </div>
      </header>

      <div className="mt-2.5 text-center">
        <h1 className="text-lg font-bold uppercase tracking-wide">
          BẢNG KÊ PHIẾU GIAO HÀNG
        </h1>
        <p className="mt-0.5 text-[11px] text-gray-600 font-medium">
          (Tổng hợp {invoices.length} phiếu giao hàng)
        </p>
      </div>

      {/* Thông tin khách hàng dùng chung */}
      <section className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs border-y border-dashed border-gray-400 py-1.5">
        {commonCustomer ? (
          <>
            <p>
              <span className="text-gray-700">Khách hàng:</span>{" "}
              <strong className="uppercase">{commonCustomer.customerName || "Khách lẻ"}</strong>
            </p>
            <p className="text-right">
              <span className="text-gray-700">SĐT:</span>{" "}
              <strong>{commonCustomer.customerPhone || "—"}</strong>
            </p>
            {commonCustomer.deliveryAddress && (
              <p className="col-span-2">
                <span className="text-gray-700">Địa chỉ:</span>{" "}
                {commonCustomer.deliveryAddress}
              </p>
            )}
          </>
        ) : (
          <p className="col-span-2 text-gray-700">
            <strong>Khách hàng:</strong> Nhiều khách hàng ({invoices.length} phiếu chi tiết bên dưới)
          </p>
        )}
      </section>

      {/* 2. NỘI DUNG TỪNG PHIẾU NỐI TIẾP NHAU */}
      <div className="mt-3 space-y-3">
        {invoices.map((inv, index) => {
          const invTotalQty = inv.items.reduce((s, it) => s + it.exportQuantity, 0);
          return (
            <div key={inv.id} className="invoice-sub-block border border-black/50 p-2">
              <div className="flex flex-wrap items-center justify-between gap-1 border-b border-black/30 pb-1 mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-black px-1.5 py-0.5 text-[10px] font-bold text-white">
                    #{index + 1}
                  </span>
                  <strong className="font-mono text-xs">{inv.invoiceCode}</strong>
                  {!isSameCustomer && inv.customerName && (
                    <span className="text-xs text-gray-700 font-medium">
                      ({inv.customerName})
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-gray-700">
                  {formatDateTime(inv.completedAt ?? inv.createdAt)} ·{" "}
                  <span className="font-medium">
                    {inv.exportType === "DELIVERY" ? "Giao hàng" : "Bán tại nhà"}
                  </span>
                </div>
              </div>

              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-black/50 px-1.5 py-1 text-center w-7">STT</th>
                    <th className="border border-black/50 px-1.5 py-1 text-left">Tên hàng</th>
                    <th className="border border-black/50 px-1.5 py-1 text-center w-12">ĐVT</th>
                    <th className="border border-black/50 px-1.5 py-1 text-right w-11">SL</th>
                    {includePrice && (
                      <>
                        <th className="border border-black/50 px-1.5 py-1 text-right w-22 whitespace-nowrap">Đơn giá</th>
                        <th className="border border-black/50 px-1.5 py-1 text-right w-28 whitespace-nowrap">Thành tiền</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {inv.items.map((item, itemIdx) => {
                    const origPrice = item.originalPrice ?? item.product.productPrice;
                    const sellingPrice = item.unitPrice ?? item.product.productPrice;
                    const hasDiscount = origPrice > sellingPrice;
                    return (
                      <tr key={item.id}>
                        <td className="border border-black/40 px-1.5 py-1 text-center align-top text-gray-600">
                          {itemIdx + 1}
                        </td>
                        <td className="border border-black/40 px-1.5 py-1 align-top">
                          <span className="font-medium text-black">{item.product.productName}</span>
                          {includePrice && hasDiscount && (
                            <span className="ml-1.5 text-[10px] text-emerald-700 font-medium">
                              (Giảm {formatVnd(origPrice - sellingPrice)}/sp)
                            </span>
                          )}
                          {item.lineNote && (
                            <span className="ml-1.5 text-[10px] italic text-gray-500">
                              ({item.lineNote})
                            </span>
                          )}
                        </td>
                        <td className="border border-black/40 px-1.5 py-1 text-center align-top">
                          {item.product.productUnit}
                        </td>
                        <td className="border border-black/40 px-1.5 py-1 text-right font-medium align-top tabular">
                          {item.exportQuantity}
                        </td>
                        {includePrice && (
                          <>
                            <td className="border border-black/40 px-1.5 py-1 text-right align-top tabular whitespace-nowrap">
                              {formatVnd(sellingPrice)}
                            </td>
                            <td className="border border-black/40 px-1.5 py-1 text-right font-medium align-top tabular whitespace-nowrap">
                              {formatVnd(sellingPrice * item.exportQuantity)}
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-50">
                    <td colSpan={3} className="border border-black/50 px-1.5 py-0.5 text-right text-[11px] font-semibold">
                      SL phiếu {inv.invoiceCode}:
                    </td>
                    <td className="border border-black/50 px-1.5 py-0.5 text-right text-[11px] font-bold tabular">
                      {invTotalQty}
                    </td>
                    {includePrice && (
                      <>
                        <td className="border border-black/50 px-1.5 py-0.5 text-right text-[11px] font-semibold">
                          {inv.shippingFee > 0 ? `+Ship ${formatVnd(inv.shippingFee)}` : "Tạm tính"}
                        </td>
                        <td className="border border-black/50 px-1.5 py-0.5 text-right text-[11px] font-bold tabular whitespace-nowrap">
                          {formatVnd(inv.totalAmount)}
                        </td>
                      </>
                    )}
                  </tr>
                </tfoot>
              </table>

              {inv.exportNote && (
                <p className="mt-1 text-[11px] text-gray-600 italic">
                  <strong>Ghi chú:</strong> {inv.exportNote}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* 3. BẢNG TỔNG HỢP CHUNG 1 LẦN Ở CUỐI */}
      <table className="mt-3 w-full border-collapse text-xs break-inside-avoid">
        <tbody>
          <tr className="bg-gray-50 font-bold">
            <td className="border border-black/70 px-2 py-1.5 text-right uppercase">
              Tổng số lượng ({invoices.length} phiếu)
            </td>
            <td className="border border-black/70 px-2 py-1.5 text-right w-32 tabular whitespace-nowrap">
              {totalQuantity} sp
            </td>
          </tr>
          {includePrice && (
            <>
              {totalShippingFee > 0 && (
                <>
                  <tr>
                    <td className="border border-black/70 px-2 py-1 text-right">
                      Tổng tiền hàng
                    </td>
                    <td className="border border-black/70 px-2 py-1 text-right tabular whitespace-nowrap">
                      {formatVnd(totalGoodsAmount)}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-black/70 px-2 py-1 text-right">
                      Tổng phí giao hàng (ship)
                    </td>
                    <td className="border border-black/70 px-2 py-1 text-right tabular whitespace-nowrap">
                      {formatVnd(totalShippingFee)}
                    </td>
                  </tr>
                </>
              )}
              <tr className="bg-gray-100 font-bold">
                <td className="border border-black/80 px-2 py-1.5 text-center uppercase">
                  Thành tiền
                </td>
                <td className="border border-black/80 px-2 py-1.5 text-right text-sm tabular whitespace-nowrap">
                  {formatVnd(grandTotalAmount)}
                </td>
              </tr>
              <tr>
                <td className="border border-black/70 px-2 py-1 text-center uppercase font-semibold">
                  Khách thanh toán
                </td>
                <td className="border border-black/70 px-2 py-1 text-right font-semibold tabular whitespace-nowrap">
                  {formatVnd(totalPaidAmount)}
                </td>
              </tr>
              <tr>
                <td className="border border-black/70 px-2 py-1 text-center uppercase font-bold">
                  Nợ mới
                </td>
                <td className="border border-black/70 px-2 py-1 text-right font-bold tabular whitespace-nowrap">
                  {formatVnd(combinedNewDebt)}
                </td>
              </tr>
              {hasLinkedCustomer && (
                <>
                  <tr>
                    <td className="border border-black/70 px-2 py-1 text-center uppercase font-semibold">
                      Tổng nợ cũ
                    </td>
                    <td className="border border-black/70 px-2 py-1 text-right font-semibold tabular whitespace-nowrap">
                      {formatVnd(previousDebt)}
                    </td>
                  </tr>
                  <tr className="bg-gray-100 font-bold">
                    <td className="border border-black/80 px-2 py-1.5 text-center uppercase">
                      Tổng nợ (nợ cũ + nợ mới)
                    </td>
                    <td className="border border-black/80 px-2 py-1.5 text-right text-sm tabular whitespace-nowrap">
                      {formatVnd(customerTotalDebt)}
                    </td>
                  </tr>
                  {advanceAmount > 0 && (
                    <tr>
                      <td className="border border-black/70 px-2 py-1 text-center text-[11px] font-medium text-emerald-700">
                        Tiền trả trước còn dư
                      </td>
                      <td className="border border-black/70 px-2 py-1 text-right font-semibold text-emerald-700 tabular whitespace-nowrap">
                        {formatVnd(advanceAmount)}
                      </td>
                    </tr>
                  )}
                </>
              )}
            </>
          )}
        </tbody>
      </table>

      {/* KHỐI CHỮ KÝ */}
      <div className="mt-5 grid grid-cols-2 text-center text-xs break-inside-avoid">
        <div>
          <strong className="block font-bold">Người mua</strong>
          <span className="text-[10px] text-gray-500">(Ký, ghi rõ họ tên)</span>
          <div className="h-14" />
        </div>
        <div>
          <strong className="block font-bold">Người bán</strong>
          <span className="text-[10px] text-gray-500">(Ký, ghi rõ họ tên)</span>
          <div className="h-14" />
        </div>
      </div>

      <div className="mt-2 pt-1.5 border-t border-dashed border-gray-300 flex items-center justify-between text-[10px] text-gray-500">
        <span>Thời gian in: {printTime}</span>
        <span>{STORE_NAME}</span>
      </div>
    </div>
  );
}

export function BatchPrintPage() {
  const searchParams = useSearchParams();
  const idsParam = searchParams.get("ids") || "";
  const [includePrice, setIncludePrice] = useState(
    searchParams.get("includePrice") === "true"
  );

  const invoiceIds = idsParam
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  const results = useQueries({
    queries: invoiceIds.map((id) => ({
      queryKey: ["exports", id],
      queryFn: () => exportsService.detail(id),
      enabled: Boolean(id),
    })),
  });

  const isLoading = results.some((r) => r.isLoading);
  const invoices = results
    .map((r) => r.data)
    .filter((inv): inv is NonNullable<typeof inv> => Boolean(inv));

  if (!invoiceIds.length) {
    return (
      <div className="p-10 text-center text-sm text-muted-foreground">
        Không có mã phiếu nào được chọn để in.
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="p-10 text-center text-sm">
        Đang tải dữ liệu {invoiceIds.length} phiếu giao hàng...
      </div>
    );
  }

  if (!invoices.length) {
    return (
      <div className="p-10 text-center text-sm text-danger">
        Không thể tải thông tin các phiếu đã chọn.
      </div>
    );
  }

  if (invoices.length === 1) {
    const singleInvoice = invoices[0];
    return (
      <main className="print-page mx-auto my-6 max-w-[148mm] bg-white p-6 text-black shadow-xl rounded-sm print:m-0 print:p-0 print:max-w-none print:shadow-none print:rounded-none">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b pb-3 print:hidden">
          <label className="flex items-center gap-2 text-xs font-semibold text-gray-800 cursor-pointer select-none bg-gray-50 hover:bg-gray-100 px-3 py-1.5 rounded-md border transition">
            <input
              type="checkbox"
              checked={includePrice}
              onChange={(e) => setIncludePrice(e.target.checked)}
              className="size-4 rounded accent-primary cursor-pointer"
            />
            <span>Hiển thị giá &amp; công nợ ({includePrice ? "Có giá" : "Không giá"})</span>
          </label>
          <Button onClick={() => window.print()} size="sm" className="gap-2">
            <Printer className="size-4" /> In / Lưu PDF
          </Button>
        </div>

        <SingleInvoicePrintView invoice={singleInvoice} includePrice={includePrice} />
      </main>
    );
  }

  return (
    <main className="print-page mx-auto my-6 max-w-[148mm] bg-white p-6 text-black shadow-xl rounded-sm print:m-0 print:p-0 print:max-w-none print:shadow-none print:rounded-none">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b pb-3 print:hidden">
        <label className="flex items-center gap-2 text-xs font-semibold text-gray-800 cursor-pointer select-none bg-gray-50 hover:bg-gray-100 px-3 py-1.5 rounded-md border transition">
          <input
            type="checkbox"
            checked={includePrice}
            onChange={(e) => setIncludePrice(e.target.checked)}
            className="size-4 rounded accent-primary cursor-pointer"
          />
          <span>Hiển thị giá &amp; công nợ ({includePrice ? "Có giá" : "Không giá"})</span>
        </label>
        <Button onClick={() => window.print()} size="sm" className="gap-2">
          <Printer className="size-4" /> In ({invoices.length} phiếu) / Lưu PDF
        </Button>
      </div>

      <MergedInvoicesPrintView invoices={invoices} includePrice={includePrice} />
    </main>
  );
}

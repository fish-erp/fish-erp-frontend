"use client";
import { useState } from "react";
import { Printer } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatVnd } from "@/lib/format";
import { useExport } from "../hooks/use-exports";
import { BrandLogo } from "@/components/brand-logo";
import type { ExportInvoice } from "../types/export";

// =========================================================================
// THÔNG TIN CỬA HÀNG TRÊN PHIẾU GIAO HÀNG (Sửa tại đây khi cần)
// =========================================================================
export const STORE_NAME = "HVG";
export const STORE_PHONE_1 = "0345.172.752";
export const STORE_PHONE_2 = "0948.390.226";

export function SingleInvoicePrintView({
  invoice,
  includePrice,
}: {
  invoice: ExportInvoice;
  includePrice: boolean;
}) {
  const totalQuantity = invoice.items.reduce((sum, item) => sum + item.exportQuantity, 0);
  const shipPerUnit =
    invoice.shippingFee > 0 && totalQuantity > 0
      ? Math.round(invoice.shippingFee / totalQuantity)
      : null;

  const isCompleted = invoice.exportStatus === "COMPLETED";
  const paidThisOrder = isCompleted ? (invoice.paidAmount ?? 0) : (invoice.plannedPaidAmount ?? 0);
  const newDebt = isCompleted
    ? (invoice.outstandingAmount ?? Math.max(0, invoice.totalAmount - paidThisOrder))
    : Math.max(0, invoice.totalAmount - paidThisOrder);
  const hasCustomer = Boolean(invoice.customerId);
  const previousDebt = hasCustomer ? (invoice.previousDebt ?? 0) : 0;
  const totalDebt = hasCustomer
    ? (invoice.customerTotalDebt ?? (previousDebt + newDebt))
    : newDebt;
  const advanceAmount = hasCustomer ? (invoice.customerAdvanceAmount ?? 0) : 0;
  const printTime = formatDateTime(new Date());

  return (
    <div className="invoice-sheet bg-white text-black font-sans text-xs leading-snug">
      {/* Header kiểu mẫu gọn gàng cho HVG */}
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

      {/* Số phiếu | Tiêu đề | Ngày */}
      <div className="mt-2.5 flex items-baseline justify-between gap-2 text-[11px]">
        <span className="font-medium whitespace-nowrap">
          Số: <strong className="font-mono">{invoice.invoiceCode}</strong>
        </span>
        <h1 className="text-lg font-bold uppercase tracking-wide text-center leading-tight">
          PHIẾU GIAO HÀNG
        </h1>
        <span className="font-medium whitespace-nowrap text-right">
          Ngày: <strong>{formatDateTime(invoice.completedAt ?? invoice.createdAt)}</strong>
        </span>
      </div>

      {/* Thông tin khách hàng */}
      <section className="mt-2.5 space-y-1 text-xs">
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-0.5">
          <p>
            <span className="text-gray-700">Khách hàng:</span>{" "}
            <strong className="uppercase">{invoice.customerName || "Khách lẻ"}</strong>
          </p>
          <p>
            <span className="text-gray-700">SĐT:</span>{" "}
            <strong>{invoice.customerPhone || "—"}</strong>
          </p>
        </div>
        <p>
          <span className="text-gray-700">Hình thức:</span>{" "}
          <strong>{invoice.exportType === "DELIVERY" ? "Giao hàng" : "Bán tại nhà"}</strong>
          {invoice.deliveryAddress && (
            <>
              {"  ·  "}
              <span className="text-gray-700">Địa chỉ:</span>{" "}
              <span>{invoice.deliveryAddress}</span>
            </>
          )}
        </p>
        {invoice.exportNote && (
          <p>
            <span className="text-gray-700">Ghi chú:</span>{" "}
            <span className="italic">{invoice.exportNote}</span>
          </p>
        )}
      </section>

      {/* Bảng sản phẩm kẻ viền đầy đủ */}
      <table className="mt-2.5 w-full border-collapse text-xs">
        <thead>
          <tr className="bg-gray-100">
            <th className="border border-black/70 px-1.5 py-1.5 text-center w-8">STT</th>
            <th className="border border-black/70 px-2 py-1.5 text-left">Tên hàng</th>
            <th className="border border-black/70 px-1.5 py-1.5 text-center w-12">ĐVT</th>
            <th className="border border-black/70 px-1.5 py-1.5 text-right w-12">SL</th>
            {includePrice && (
              <>
                <th className="border border-black/70 px-1.5 py-1.5 text-right w-22 whitespace-nowrap">Đơn giá</th>
                <th className="border border-black/70 px-2 py-1.5 text-right w-28 whitespace-nowrap">Thành tiền</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((item, index) => {
            const origPrice = item.originalPrice ?? item.product.productPrice;
            const sellingPrice = item.unitPrice ?? item.product.productPrice;
            const hasDiscount = origPrice > sellingPrice;
            return (
              <tr key={item.id}>
                <td className="border border-black/60 px-1.5 py-1.5 text-center align-top">
                  {index + 1}
                </td>
                <td className="border border-black/60 px-2 py-1.5 align-top">
                  <div className="font-semibold text-black">{item.product.productName}</div>
                  <div className="font-mono text-[10px] text-gray-500">{item.product.productCode}</div>
                  {includePrice && hasDiscount && (
                    <div className="text-[10px] text-emerald-700 font-medium">
                      Gốc: {formatVnd(origPrice)} (Giảm {formatVnd(origPrice - sellingPrice)}/sp)
                    </div>
                  )}
                  {item.lineNote && (
                    <div className="text-[10px] italic text-gray-600">{item.lineNote}</div>
                  )}
                </td>
                <td className="border border-black/60 px-1.5 py-1.5 text-center align-top">
                  {item.product.productUnit}
                </td>
                <td className="border border-black/60 px-1.5 py-1.5 text-right font-semibold align-top tabular">
                  {item.exportQuantity}
                </td>
                {includePrice && (
                  <>
                    <td className="border border-black/60 px-1.5 py-1.5 text-right align-top tabular whitespace-nowrap">
                      {formatVnd(sellingPrice)}
                    </td>
                    <td className="border border-black/60 px-2 py-1.5 text-right font-semibold align-top tabular whitespace-nowrap">
                      {formatVnd(sellingPrice * item.exportQuantity)}
                    </td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          {/* Luôn hiển thị tổng số lượng */}
          <tr className="bg-gray-50 font-bold">
            <td colSpan={3} className="border border-black/70 px-2 py-1.5 text-right uppercase">
              Tổng số lượng
            </td>
            <td className="border border-black/70 px-1.5 py-1.5 text-right tabular">
              {totalQuantity}
            </td>
            {includePrice && (
              <>
                <td className="border border-black/70 px-1.5 py-1.5 text-right text-[11px] font-semibold">
                  {invoice.shippingFee > 0 ? "Tiền hàng" : ""}
                </td>
                <td className="border border-black/70 px-2 py-1.5 text-right tabular whitespace-nowrap">
                  {invoice.shippingFee > 0
                    ? formatVnd(invoice.totalAmount - invoice.shippingFee)
                    : ""}
                </td>
              </>
            )}
          </tr>

          {includePrice && (
            <>
              {invoice.shippingFee > 0 && (
                <tr>
                  <td colSpan={5} className="border border-black/70 px-2 py-1 text-right text-gray-800">
                    Phí giao hàng (ship)
                    {shipPerUnit !== null && (
                      <span className="text-[10px] text-gray-500 ml-1">
                        ({formatVnd(shipPerUnit)} × {totalQuantity} sp)
                      </span>
                    )}
                  </td>
                  <td className="border border-black/70 px-2 py-1 text-right font-medium tabular whitespace-nowrap">
                    {formatVnd(invoice.shippingFee)}
                  </td>
                </tr>
              )}
              <tr className="font-bold bg-gray-100">
                <td colSpan={5} className="border border-black/80 px-2 py-1.5 text-center uppercase text-xs">
                  Thành tiền
                </td>
                <td className="border border-black/80 px-2 py-1.5 text-right text-sm tabular whitespace-nowrap">
                  {formatVnd(invoice.totalAmount)}
                </td>
              </tr>
              {invoice.exportStatus === "CANCELLED" ? (
                <tr>
                  <td colSpan={6} className="border border-black/70 px-2 py-1.5 text-center font-bold text-red-700">
                    PHIẾU ĐÃ HỦY
                  </td>
                </tr>
              ) : (
                <>
                  <tr>
                    <td colSpan={5} className="border border-black/70 px-2 py-1 text-center uppercase font-semibold">
                      Khách thanh toán
                    </td>
                    <td className="border border-black/70 px-2 py-1 text-right font-semibold tabular whitespace-nowrap">
                      {formatVnd(paidThisOrder)}
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={5} className="border border-black/70 px-2 py-1 text-center uppercase font-bold">
                      Nợ mới
                    </td>
                    <td className="border border-black/70 px-2 py-1 text-right font-bold tabular whitespace-nowrap">
                      {formatVnd(newDebt)}
                    </td>
                  </tr>
                  {hasCustomer && (
                    <>
                      <tr>
                        <td colSpan={5} className="border border-black/70 px-2 py-1 text-center uppercase font-semibold">
                          Tổng nợ cũ
                        </td>
                        <td className="border border-black/70 px-2 py-1 text-right font-semibold tabular whitespace-nowrap">
                          {formatVnd(previousDebt)}
                        </td>
                      </tr>
                      <tr className="bg-gray-100 font-bold">
                        <td colSpan={5} className="border border-black/80 px-2 py-1.5 text-center uppercase text-xs">
                          Tổng nợ (nợ cũ + nợ mới)
                        </td>
                        <td className="border border-black/80 px-2 py-1.5 text-right text-sm tabular whitespace-nowrap">
                          {formatVnd(totalDebt)}
                        </td>
                      </tr>
                      {advanceAmount > 0 && (
                        <tr>
                          <td colSpan={5} className="border border-black/70 px-2 py-1 text-center text-[11px] font-medium text-emerald-700">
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
            </>
          )}
        </tfoot>
      </table>

      {/* Lưu ý ngắn gọn */}
      <div className="mt-3 text-[11px] text-gray-800 space-y-0.5">
        <p>
          <strong>Lưu ý:</strong> Mong quý khách kiểm tra kỹ số lượng hàng hóa
          {includePrice ? " và số tiền thanh toán" : ""} trước khi nhận hàng.
        </p>
        <p className="italic font-medium">Xin chân thành cảm ơn &amp; Hẹn gặp lại quý khách!</p>
      </div>

      {/* Phần ký nhận */}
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

      {/* Chân phiếu */}
      <div className="mt-2 pt-1.5 border-t border-dashed border-gray-300 flex items-center justify-between text-[10px] text-gray-500">
        <span>Thời gian in: {printTime}</span>
        <span>{STORE_NAME}</span>
      </div>
    </div>
  );
}

export function PrintExportPage({ id }: { id: string }) {
  const searchParams = useSearchParams();
  const [includePrice, setIncludePrice] = useState(
    searchParams.get("includePrice") === "true"
  );
  const query = useExport(id);

  if (query.isLoading) {
    return <div className="p-10 text-center text-sm">Đang tải phiếu giao hàng...</div>;
  }
  if (!query.data) {
    return <div className="p-10 text-center text-sm text-danger">Không thể tải phiếu giao hàng.</div>;
  }

  const invoice = query.data;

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

      <SingleInvoicePrintView invoice={invoice} includePrice={includePrice} />
    </main>
  );
}

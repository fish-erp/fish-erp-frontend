"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { formatMoneyPreview } from "@/lib/format";
import { customerService, useInvalidateCustomers, type Customer } from "./customers";

// Mount on open so cancelling a nested quick-create never resets its parent invoice.
export function CustomerEditor({ customer, initialSearch = "", onClose, onSaved }: { customer?: Customer; initialSearch?: string; onClose: () => void; onSaved?: (customer: Customer) => void }) {
  const [name, setName] = useState(customer?.name ?? (/^[+\d\s.-]+$/.test(initialSearch) ? "" : initialSearch));
  const [phoneNumber, setPhone] = useState(customer?.phoneNumber ?? (/^[+\d\s.-]+$/.test(initialSearch) ? initialSearch : ""));
  const [address, setAddress] = useState(customer?.address ?? "");
  const [openingDebt, setOpeningDebt] = useState(customer?.openingDebt ? String(customer.openingDebt) : "");
  const [openingDebtNote, setOpeningDebtNote] = useState(customer?.openingDebtNote ?? "");
  const [pending, setPending] = useState(false);
  const invalidate = useInvalidateCustomers();
  return <Dialog.Root open onOpenChange={open => { if (!open && !pending) onClose(); }}><Dialog.Portal>
    <Dialog.Overlay className="fixed inset-0 z-[60] bg-foreground/40 backdrop-blur-xs" />
    <Dialog.Content className="fixed inset-x-0 bottom-0 z-[60] max-h-[92vh] w-full rounded-t-3xl border-t bg-white p-5 pb-8 shadow-2xl overflow-y-auto sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[90vh] sm:w-[calc(100%-2rem)] sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:p-6 sm:border">
      <div className="flex items-center justify-between"><Dialog.Title className="text-lg sm:text-xl font-bold">{customer ? "Sửa khách hàng" : "Thêm khách hàng"}</Dialog.Title><Dialog.Close disabled={pending} aria-label="Đóng" className="p-2 rounded-full hover:bg-muted"><X className="size-5" /></Dialog.Close></div>
      <Dialog.Description className="mt-2 text-sm text-muted-foreground">
        Số điện thoại và nợ cũ đầu kỳ có thể để trống hoặc cập nhật linh hoạt sau.
      </Dialog.Description>
      <form
        className="mt-5 space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          if (pending) return;
          const debtNum = openingDebt.trim() === "" ? 0 : Number(openingDebt);
          if (Number.isNaN(debtNum) || debtNum < 0) {
            toast.error("Số tiền nợ cũ không hợp lệ");
            return;
          }
          setPending(true);
          try {
            const input = {
              name: name.trim(),
              phoneNumber: phoneNumber.trim() || undefined,
              address: address.trim() || undefined,
              openingDebt: debtNum,
              openingDebtNote: openingDebtNote.trim() || undefined,
            };
            const result = customer
              ? await customerService.update(customer.id, input)
              : await customerService.create(input);
            await invalidate();
            toast.success("Đã lưu khách hàng");
            onSaved?.(result);
            onClose();
          } catch (error) {
            toast.error(
              error instanceof Error ? error.message : "Không thể lưu khách hàng"
            );
          } finally {
            setPending(false);
          }
        }}
      >
        <label className="block text-sm font-medium">
          Tên khách hàng
          <Input
            autoFocus
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="block text-sm font-medium">
          Số điện thoại{" "}
          <span className="text-xs font-normal text-muted-foreground">
            (không bắt buộc)
          </span>
          <Input
            type="tel"
            placeholder="Nhập SĐT (có thể để trống)"
            maxLength={20}
            value={phoneNumber}
            onChange={(e) => setPhone(e.target.value)}
          />
        </label>
        <label className="block text-sm font-medium">
          Địa chỉ
          <Textarea
            maxLength={500}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
        </label>
        <div className="rounded-xl border border-danger/20 bg-danger-soft/40 p-3.5 space-y-3">
          <label className="block text-sm font-medium text-foreground">
            Nợ cũ / Nợ đầu kỳ (đ){" "}
            <span className="text-xs font-normal text-muted-foreground">
              (không bắt buộc)
            </span>
            <Input
              type="number"
              min="0"
              step="any"
              placeholder="Ví dụ: 2000000 (nợ từ sổ tay)"
              value={openingDebt}
              onChange={(e) => setOpeningDebt(e.target.value)}
              className="mt-1 bg-white"
            />
            {Number(openingDebt) > 0 && (
              <p className="mt-1 text-xs font-semibold text-danger">
                👉 {formatMoneyPreview(openingDebt)}
              </p>
            )}
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Ghi chú nợ cũ
            <Input
              maxLength={500}
              placeholder="Ví dụ: Nợ sổ tay chuyển sang ngày 20/12"
              value={openingDebtNote}
              onChange={(e) => setOpeningDebtNote(e.target.value)}
              className="mt-1 bg-white text-sm"
            />
          </label>
        </div>
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={onClose}
          >
            Đóng
          </Button>
          <Button disabled={pending || !name.trim()}>
            {pending
              ? "Đang lưu…"
              : customer
              ? "Lưu thay đổi"
              : "Tạo khách hàng"}
          </Button>
        </div>
      </form>
    </Dialog.Content>
  </Dialog.Portal></Dialog.Root>;
}

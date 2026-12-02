import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Receipt, Printer, CheckCircle2 } from "lucide-react";

interface DischargeInvoiceDialogProps {
  patient: any;
  prescriptionsCount?: number;
  onConfirmDischarge: () => void;
  isDischarging?: boolean;
}

export const DischargeInvoiceDialog: React.FC<DischargeInvoiceDialogProps> = ({
  patient,
  prescriptionsCount = 0,
  onConfirmDischarge,
  isDischarging = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [days, setDays] = useState("2");
  const [bedRate, setBedRate] = useState("120");
  const [consultFee, setConsultFee] = useState("80");
  const [pharmacyFee, setPharmacyFee] = useState(String(Math.max(30, prescriptionsCount * 25)));
  const [discount, setDiscount] = useState("0");

  const daysNum = Math.max(1, parseFloat(days) || 1);
  const bedTotal = daysNum * (parseFloat(bedRate) || 0);
  const consultTotal = parseFloat(consultFee) || 0;
  const pharmTotal = parseFloat(pharmacyFee) || 0;
  const discTotal = parseFloat(discount) || 0;
  const grandTotal = Math.max(0, bedTotal + consultTotal + pharmTotal - discTotal);

  const printInvoice = () => {
    const win = window.open("", "_blank");
    if (!win) return;
    const invoiceId = `INV-${Date.now().toString().slice(-6)}`;
    win.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Hospital Invoice - ${patient?.name}</title>
        <style>
          body { font-family: 'Segoe UI', sans-serif; padding: 40px; color: #0f172a; }
          .header { display: flex; justify-content: space-between; border-bottom: 3px solid #0284c7; padding-bottom: 18px; }
          .brand { font-size: 26px; font-weight: 900; color: #0284c7; }
          .meta { text-align: right; font-size: 13px; color: #475569; }
          .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin: 20px 0; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 14px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th { background: #0284c4; color: #fff; text-align: left; padding: 10px 14px; font-size: 13px; }
          td { padding: 10px 14px; border-bottom: 1px solid #e2e8f0; font-size: 14px; }
          .total-row td { font-weight: 900; font-size: 17px; background: #f0f9ff; color: #0369a1; border-top: 2px solid #0284c7; }
          .footer { margin-top: 50px; display: flex; justify-content: space-between; font-size: 12px; color: #64748b; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="brand">OPTICARE CENTRAL HOSPITAL</div>
            <div style="font-size:12px;color:#64748b;">Official Billing &amp; Discharge Statement</div>
          </div>
          <div class="meta">
            <strong>Invoice #:</strong> ${invoiceId}<br/>
            <strong>Date:</strong> ${new Date().toLocaleDateString()}
          </div>
        </div>
        <div class="box">
          <div><strong>Patient Name:</strong> ${patient?.name || "N/A"}</div>
          <div><strong>Department:</strong> ${patient?.department || "General"}</div>
          <div><strong>Age:</strong> ${patient?.age || "N/A"} Yrs</div>
          <div><strong>Ward / Bed:</strong> ${patient?.bed || "Virtual Ward"}</div>
        </div>
        <table>
          <thead>
            <tr><th>Description</th><th>Qty / Rate</th><th style="text-align:right;">Amount ($)</th></tr>
          </thead>
          <tbody>
            <tr><td>Ward &amp; Bed Accommodation</td><td>${daysNum} day(s) × $${bedRate}</td><td style="text-align:right;">$${bedTotal.toFixed(2)}</td></tr>
            <tr><td>Physician Consultation &amp; Monitoring</td><td>Standard</td><td style="text-align:right;">$${consultTotal.toFixed(2)}</td></tr>
            <tr><td>Pharmacy &amp; Medication Administration</td><td>${prescriptionsCount} active Rx</td><td style="text-align:right;">$${pharmTotal.toFixed(2)}</td></tr>
            <tr><td>Hospital Discount / Waiver</td><td>—</td><td style="text-align:right;">-$${discTotal.toFixed(2)}</td></tr>
            <tr class="total-row"><td colspan="2">Total Net Payable</td><td style="text-align:right;">$${grandTotal.toFixed(2)}</td></tr>
          </tbody>
        </table>
        <div class="footer">
          <div>Thank you for choosing OptiCare Hospital.</div>
          <div>Authorized Billing Officer Signature: ______________________</div>
        </div>
      </body>
      </html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="text-rose-500 border-rose-200 hover:bg-rose-50 rounded-xl font-bold text-xs flex items-center gap-1.5"
        >
          <Receipt className="h-3.5 w-3.5" /> Discharge &amp; Bill
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md rounded-3xl bg-white dark:bg-zinc-950 p-6">
        <DialogHeader>
          <DialogTitle className="text-xl font-black flex items-center gap-2">
            <Receipt className="h-5 w-5 text-brand" /> Discharge &amp; Hospital Billing
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3 mt-2">
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-zinc-900 border text-xs flex justify-between">
            <span>Patient: <strong>{patient?.name}</strong></span>
            <span>Bed: <strong>{patient?.bed || "Virtual"}</strong></span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Days Admitted</Label>
              <Input type="number" min="1" value={days} onChange={(e) => setDays(e.target.value)} className="rounded-xl h-9" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Bed Rate / Day ($)</Label>
              <Input type="number" min="0" value={bedRate} onChange={(e) => setBedRate(e.target.value)} className="rounded-xl h-9" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Consultation Fee ($)</Label>
              <Input type="number" min="0" value={consultFee} onChange={(e) => setConsultFee(e.target.value)} className="rounded-xl h-9" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Pharmacy &amp; Labs ($)</Label>
              <Input type="number" min="0" value={pharmacyFee} onChange={(e) => setPharmacyFee(e.target.value)} className="rounded-xl h-9" />
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Discount ($)</Label>
            <Input type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} className="rounded-xl h-9" />
          </div>

          <div className="p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300">Total Payable</span>
            <span className="text-2xl font-black text-sky-700 dark:text-sky-300">${grandTotal.toFixed(2)}</span>
          </div>

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" onClick={printInvoice} className="flex-1 rounded-xl h-10 font-semibold flex items-center gap-1.5">
              <Printer className="h-4 w-4" /> Print Invoice
            </Button>
            <Button
              type="button"
              disabled={isDischarging}
              onClick={() => {
                onConfirmDischarge();
                setIsOpen(false);
              }}
              className="flex-1 rounded-xl h-10 bg-rose-600 hover:bg-rose-700 text-white font-bold flex items-center gap-1.5"
            >
              <CheckCircle2 className="h-4 w-4" /> {isDischarging ? "Discharging..." : "Confirm Discharge"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DischargeInvoiceDialog;

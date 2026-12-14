import { parseSms, parseSelfTransfer } from "../lib/sms-parse";

const cases: Array<{
  label: string;
  msg: string;
  expect: Partial<{ amount: number; merchant: string }>;
}> = [
  {
    label: "Thawani .800 (leading decimal)",
    msg: "عزيزي المستخدم ، تم استخدام بطاقة موجب الخاصة بك رقم 4000XXXXXXXX4242 لدفع مبلغ .800 OMR  إلى Thawani APP             > بتاريخ 02/08/2026. الرصيد المتاح لديك هو 12.500 OMR ر.ع.",
    expect: { amount: 0.8, merchant: "Thawani APP" },
  },
  {
    label: "Thawani 1.000",
    msg: "عزيزي المستخدم ، تم استخدام بطاقة موجب الخاصة بك رقم 4000XXXXXXXX4242 لدفع مبلغ 1.000 OMR  إلى Thawani APP             > بتاريخ 01/08/2026. الرصيد المتاح لديك هو 13.300 OMR ر.ع.",
    expect: { amount: 1, merchant: "Thawani APP" },
  },
  {
    label: "POS debit 4.800 (regression)",
    msg: "تم خصم 4.800 OMR من حسابك رقم 0100XXXXXXXX0011 بإستخدام بطاقة الخصم المباشر في 615032-MAMA TEA PO BOX 146 PC MUSC بتاريخ 2026/07/28 21:27:38. رصيدك الحالي هو 842.250 OMR.",
    expect: { amount: 4.8, merchant: "MAMA TEA PO BOX 146 PC MUSC" },
  },
  {
    label: "Wallet transfer 157.000 (regression)",
    msg: "عزيزي الزبون، لقد قمت بإرسال OMR 157.000 إلى SAL********LIM من حسابك 0100XXXXXXXX0011 باستخدام خدمات الدفع عبر  االهاتف النقال/ المحفظة الإلكترونية. رقم المعاملةBMCT000000000001. رصيدك الحالي هو OMR 695.250.",
    expect: { amount: 157 },
  },
  {
    label: "Deposit 297.765 (regression)",
    msg: "تم إيداع 297.765 OMR في حسابك رقم 0100XXXXXXXX0011 بتاريخ  2026/07/27 15:42:36. رصيدك الحالي هو 1050.000 OMR.",
    expect: { amount: 297.765 },
  },
  {
    label: "Small amount 0.100 (regression)",
    msg: "تم خصم 0.100 OMR من حسابك رقم 0100XXXXXXXX0011 بإستخدام بطاقة الخصم المباشر في 858822-AMGAD INTERNATIONAL BUSAL M بتاريخ 2026/07/28 15:59:37. رصيدك الحالي هو 1049.900 OMR.",
    expect: { amount: 0.1 },
  },
];

let failed = 0;
for (const c of cases) {
  const p = parseSms(c.msg, "2026-08-02T12:56:36Z");
  const problems: string[] = [];
  if (c.expect.amount !== undefined && p.amount !== c.expect.amount)
    problems.push(`amount ${p.amount} != ${c.expect.amount}`);
  if (c.expect.merchant !== undefined && p.merchant !== c.expect.merchant)
    problems.push(`merchant "${p.merchant}" != "${c.expect.merchant}"`);
  if (problems.length) {
    failed++;
    console.log(`FAIL ${c.label}: ${problems.join("; ")}`);
    console.log("     full:", JSON.stringify({ ...p, missingFields: p.missingFields }));
  } else {
    console.log(
      `PASS ${c.label} → amount=${p.amount} merchant="${p.merchant}" account=${p.account} type=${p.type} missing=[${p.missingFields}]`,
    );
  }
}
// Self-transfer detection: both sides are the user's own accounts.
const transferMsg =
  "OMR 155.000 is debited from your A/C 0200XXXXXXXX0022 and credited to your A/C 0200XXXXXXXX0033 on 01/08/2026 18:47:34.";
const t = parseSelfTransfer(transferMsg, "2026-08-01T14:47:00Z");
if (
  !t ||
  t.amount !== 155 ||
  t.fromAccount !== "0200XXXXXXXX0022" ||
  t.toAccount !== "0200XXXXXXXX0033"
) {
  failed++;
  console.log("FAIL self-transfer:", JSON.stringify(t));
} else {
  console.log(
    `PASS self-transfer → ${t.amount} from ${t.fromAccount} to ${t.toAccount} on ${t.transactionDate}`,
  );
}
const notTransfer = parseSelfTransfer(
  "تم خصم 4.800 OMR من حسابك رقم 0100XXXXXXXX0011 بإستخدام بطاقة الخصم المباشر في 615032-MAMA TEA بتاريخ 2026/07/28.",
);
if (notTransfer) {
  failed++;
  console.log("FAIL non-transfer misdetected:", JSON.stringify(notTransfer));
} else {
  console.log("PASS non-transfer SMS not misdetected");
}

process.exit(failed ? 1 : 0);

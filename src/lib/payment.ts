import { EWalletProvider } from "@/lib/types";

export const EWALLET_PROVIDERS: EWalletProvider[] = [
  {
    id: "qris",
    name: "QRIS",
    color: "#E31E25",
    bgColor: "bg-red-50",
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='20' fill='%23E31E25'/%3E%3Ctext x='50' y='60' text-anchor='middle' fill='white' font-size='28' font-weight='bold' font-family='sans-serif'%3EQRIS%3C/text%3E%3C/svg%3E",
  },
  {
    id: "gopay",
    name: "GoPay",
    color: "#00AED6",
    bgColor: "bg-cyan-50",
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='20' fill='%2300AED6'/%3E%3Ctext x='50' y='42' text-anchor='middle' fill='white' font-size='18' font-weight='bold' font-family='sans-serif'%3EGo%3C/text%3E%3Ctext x='50' y='68' text-anchor='middle' fill='white' font-size='18' font-weight='bold' font-family='sans-serif'%3EPay%3C/text%3E%3C/svg%3E",
  },
  {
    id: "ovo",
    name: "OVO",
    color: "#4C2A86",
    bgColor: "bg-purple-50",
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='20' fill='%234C2A86'/%3E%3Ctext x='50' y='60' text-anchor='middle' fill='white' font-size='28' font-weight='bold' font-family='sans-serif'%3EOVO%3C/text%3E%3C/svg%3E",
  },
  {
    id: "dana",
    name: "DANA",
    color: "#108EE9",
    bgColor: "bg-blue-50",
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='20' fill='%23108EE9'/%3E%3Ctext x='50' y='60' text-anchor='middle' fill='white' font-size='24' font-weight='bold' font-family='sans-serif'%3EDANA%3C/text%3E%3C/svg%3E",
  },
  {
    id: "shopeepay",
    name: "ShopeePay",
    color: "#EE4D2D",
    bgColor: "bg-orange-50",
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='20' fill='%23EE4D2D'/%3E%3Ctext x='50' y='45' text-anchor='middle' fill='white' font-size='14' font-weight='bold' font-family='sans-serif'%3EShopee%3C/text%3E%3Ctext x='50' y='68' text-anchor='middle' fill='white' font-size='16' font-weight='bold' font-family='sans-serif'%3EPay%3C/text%3E%3C/svg%3E",
  },
  {
    id: "linkaja",
    name: "LinkAja",
    color: "#E82529",
    bgColor: "bg-red-50",
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='20' fill='%23E82529'/%3E%3Ctext x='50' y='45' text-anchor='middle' fill='white' font-size='16' font-weight='bold' font-family='sans-serif'%3ELink%3C/text%3E%3Ctext x='50' y='68' text-anchor='middle' fill='white' font-size='16' font-weight='bold' font-family='sans-serif'%3EAja%3C/text%3E%3C/svg%3E",
  },
];

export function getProviderById(id: string): EWalletProvider | undefined {
  return EWALLET_PROVIDERS.find((p) => p.id === id);
}

export function parsePaymentMethod(method: string): {
  type: "cash" | "debit" | "ewallet";
  providerId?: string;
  provider?: EWalletProvider;
  label: string;
} {
  if (method.startsWith("ewallet:")) {
    const providerId = method.split(":")[1];
    const provider = getProviderById(providerId);
    return {
      type: "ewallet",
      providerId,
      provider,
      label: provider?.name ?? "E-Wallet",
    };
  }
  if (method === "ewallet") return { type: "ewallet", label: "E-Wallet" };
  if (method === "debit") return { type: "debit", label: "Debit Card" };
  return { type: "cash", label: "Cash" };
}

export function buildQRPayload(
  providerId: string,
  orderId: string,
  amount: number
): string {
  if (providerId === "qris") {
    return `00020101021226380016COM.KASIRGO.WWW0114${orderId}520400005303360540${amount}5802ID5910Kasir Cafe6013Jakarta Pusat6304`;
  }
  return `${providerId}://pay?merchant=KasirCafe&order=${orderId}&amount=${amount}`;
}

export interface BusinessFormInput {
  name: string;
  type: string;
}

export interface BranchFormInput {
  businessId: string;
  name: string;
  address: string | null;
}

function normalize(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function validateBusinessInput(input: BusinessFormInput): { valid: boolean; error?: string; value?: BusinessFormInput } {
  const name = normalize(input.name);
  const type = normalize(input.type);

  if (!name) return { valid: false, error: "Nama bisnis wajib diisi." };
  if (name.length < 3) return { valid: false, error: "Nama bisnis minimal 3 karakter." };
  if (name.length > 120) return { valid: false, error: "Nama bisnis maksimal 120 karakter." };

  if (!type) return { valid: false, error: "Jenis bisnis wajib diisi." };
  if (type.length < 3) return { valid: false, error: "Jenis bisnis minimal 3 karakter." };
  if (type.length > 60) return { valid: false, error: "Jenis bisnis maksimal 60 karakter." };

  return {
    valid: true,
    value: { name, type },
  };
}

export function validateBranchInput(input: BranchFormInput): { valid: boolean; error?: string; value?: BranchFormInput } {
  const businessId = input.businessId.trim();
  const name = normalize(input.name);
  const address = input.address ? normalize(input.address) : null;

  if (!businessId) return { valid: false, error: "Bisnis tidak valid." };
  if (!name) return { valid: false, error: "Nama cabang wajib diisi." };
  if (name.length < 2) return { valid: false, error: "Nama cabang minimal 2 karakter." };
  if (name.length > 120) return { valid: false, error: "Nama cabang maksimal 120 karakter." };

  if (address && address.length > 240) {
    return { valid: false, error: "Alamat maksimal 240 karakter." };
  }

  return {
    valid: true,
    value: {
      businessId,
      name,
      address: address || null,
    },
  };
}


const currentYear = new Date().getFullYear();

export const previewTenants = [
  {
    id: "preview-tenant-1",
    name: "Maya Johnson",
    email: "maya@example.com",
    phone: "252-555-0141",
    rent_amount: 875,
    due_day: 1,
    properties: { address: "103 Nash St W", unit: "A" },
    payments: [
      { id: "p-1-1", amount: 875, month: 1, year: currentYear, paid_date: `${currentYear}-01-01`, status: "paid" },
      { id: "p-1-2", amount: 875, month: 2, year: currentYear, paid_date: `${currentYear}-02-02`, status: "paid" },
      { id: "p-1-3", amount: 875, month: 3, year: currentYear, paid_date: `${currentYear}-03-01`, status: "paid" },
    ],
    documents: [
      {
        id: "doc-1",
        name: "Lease Agreement",
        storage_path: "preview/lease.pdf",
        uploaded_at: `${currentYear}-01-01T12:00:00Z`,
      },
    ],
  },
  {
    id: "preview-tenant-2",
    name: "Andre Williams",
    email: "andre@example.com",
    phone: "252-555-0188",
    rent_amount: 925,
    due_day: 3,
    properties: { address: "208 Goldsboro St S", unit: "B" },
    payments: [
      { id: "p-2-1", amount: 925, month: 1, year: currentYear, paid_date: `${currentYear}-01-03`, status: "paid" },
      { id: "p-2-2", amount: 925, month: 2, year: currentYear, paid_date: `${currentYear}-02-03`, status: "paid" },
    ],
    documents: [],
  },
  {
    id: "preview-tenant-3",
    name: "Elena Brooks",
    email: "elena@example.com",
    phone: "252-555-0196",
    rent_amount: 815,
    due_day: 1,
    properties: { address: "411 Hines St SE", unit: null },
    payments: [
      { id: "p-3-1", amount: 815, month: 1, year: currentYear, paid_date: `${currentYear}-01-01`, status: "paid" },
      { id: "p-3-2", amount: 815, month: 2, year: currentYear, paid_date: `${currentYear}-02-04`, status: "paid" },
      { id: "p-3-3", amount: 815, month: 3, year: currentYear, paid_date: `${currentYear}-03-02`, status: "paid" },
    ],
    documents: [],
  },
];

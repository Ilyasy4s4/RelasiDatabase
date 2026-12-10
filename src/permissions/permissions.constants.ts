// Daftar kemampuan yang DIDUKUNG backend.
// Database menentukan siapa yang boleh melakukan apa, tetapi action dan
// subject tidak boleh sembarang: harus ada di daftar ini.
// (PDF bagian 3b dan 17c)

// "manage" adalah aksi khusus CASL yang berarti semua aksi
export const PERMISSION_ACTIONS = [
  'manage',
  'create',
  'read',
  'update',
  'delete',
] as const;

// Resource yang ada di aplikasi ini
export const PERMISSION_SUBJECTS = [
  'Book',
  'Category',
  'Publisher',
  'Author',
  'Customer',
  'Order',
  'Payment',
  'Shipment',
  'User',
  'Role',
  'Permission',
] as const;

// Satu-satunya placeholder yang boleh dipakai pada nilai conditions.
// Nilainya diganti dengan id pengguna yang sedang login oleh backend.
export const CONDITION_USER_ID_PLACEHOLDER = '$user.id';

export type PermissionAction = (typeof PERMISSION_ACTIONS)[number];
export type PermissionSubject = (typeof PERMISSION_SUBJECTS)[number];

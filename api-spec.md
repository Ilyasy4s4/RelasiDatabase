# API Specification — api-b

Dokumentasi ini disusun berdasarkan controller, DTO, dan service pada source project `api-b-user-separated-user.zip` setelah pemisahan `User` dan `Customer`.

## 1. Informasi Umum

- **Framework:** NestJS
- **Database/ORM:** PostgreSQL dan TypeORM
- **Format data:** JSON
- **ID:** UUID
- **Base URL lokal:** `http://localhost:3000`
- **Global prefix:** tidak ditemukan pada konfigurasi aplikasi yang diperiksa; gunakan path endpoint di bawah langsung setelah host.

Contoh request:

```http
GET http://localhost:3000/roles
Content-Type: application/json
```

> Catatan: port mengikuti konfigurasi runtime/environment project. Sesuaikan jika port aplikasi berbeda.

## 2. Konsep User dan Customer

| Entitas | Kegunaan | Relasi utama |
|---|---|---|
| `User` | Akun untuk registrasi, login, dan pemberian role | `user_roles` |
| `Customer` | Data pelanggan untuk kebutuhan bisnis | `customer_addresses`, `orders` |

`User` dan `Customer` merupakan entitas/tabel yang terpisah. Endpoint pengelolaan role menggunakan `userId`, bukan `customerId`.

## 3. Authentication API

### 3.1 Register

`POST /auth/register`

Request body:

```json
{
  "name": "Ilyas",
  "email": "ilyas@example.com",
  "password": "password123"
}
```

Validasi utama: `name` wajib berupa string; `email` wajib berformat email; `password` wajib berupa string dengan minimal 6 karakter.

### 3.2 Login

`POST /auth/login`

Request body:

```json
{
  "email": "ilyas@example.com",
  "password": "password123"
}
```

Endpoint mengembalikan hasil autentikasi dari `AuthService`. Bentuk lengkap response mengikuti implementasi service.

### 3.3 Forgot Password

`POST /auth/forgot-password`

Request body:

```json
{
  "email": "ilyas@example.com"
}
```

### 3.4 Reset Password

`POST /auth/reset-password`

Request body:

```json
{
  "token": "reset-token",
  "newPassword": "newpassword123"
}
```

Validasi `newPassword`: minimal 6 karakter.

## 4. Roles API

### 4.1 List Roles

`GET /roles`

Mengambil seluruh role beserta permission yang terhubung.

### 4.2 Detail Role

`GET /roles/{id}`

Path parameter: `id` — UUID role.

### 4.3 Create Role

`POST /roles`

Request body:

```json
{
  "name": "admin",
  "description": "Administrator aplikasi",
  "isActive": true
}
```

Ketentuan:
- `name` wajib, string, maksimal 50 karakter.
- `description` opsional, string, maksimal 255 karakter.
- `isActive` opsional, boolean; default `true`.
- Nama role harus unik.

### 4.4 Update Role

`PATCH /roles/{id}`

Request body (semua field opsional):

```json
{
  "name": "editor",
  "description": "Pengelola konten",
  "isActive": true
}
```

### 4.5 Delete Role

`DELETE /roles/{id}`

Role tidak dapat dihapus selama masih diberikan kepada satu atau lebih user. Cabut role dari user terlebih dahulu.

### 4.6 Assign Permission to Role

`POST /roles/{id}/permissions`

Request body:

```json
{
  "permissionId": "UUID_PERMISSION"
}
```

Menambahkan permission ke role. Pemanggilan berulang untuk pasangan role-permission yang sama tidak membuat relasi duplikat.

### 4.7 Revoke Permission from Role

`DELETE /roles/{id}/permissions/{permissionId}`

Mencabut relasi permission dari role. Menghasilkan not found jika permission tersebut tidak terhubung dengan role.

## 5. User Role API

### 5.1 List Roles of a User

`GET /users/{userId}/roles`

Mengambil role yang dimiliki user berdasarkan UUID `userId`.

### 5.2 Assign Role to User

`POST /users/{userId}/roles`

Request body:

```json
{
  "roleId": "UUID_ROLE"
}
```

Ketentuan:
- User harus sudah terdaftar.
- Role harus tersedia dan aktif.
- Relasi user-role tidak dibuat dua kali.

### 5.3 Revoke Role from User

`DELETE /users/{userId}/roles/{roleId}`

Mencabut role dari user. Jika user tidak memiliki role tersebut, service mengembalikan not found.

## 6. Permissions API

### 6.1 List Permissions

`GET /permissions`

Query opsional:
- `action` — filter berdasarkan jenis aksi.
- `subject` — filter berdasarkan objek/subject.

Contoh: `GET /permissions?action=update&subject=Book`

Nilai yang diperbolehkan mengikuti konstanta `PERMISSION_ACTIONS` dan `PERMISSION_SUBJECTS` pada source code.

### 6.2 Permission Options

`GET /permissions/options`

Mengambil opsi permission untuk kebutuhan pemilihan pada UI.

### 6.3 Detail Permission

`GET /permissions/{id}`

### 6.4 Create Permission

`POST /permissions`

Request body contoh:

```json
{
  "action": "read",
  "subject": "Book",
  "conditions": null,
  "inverted": false,
  "description": "Melihat data buku"
}
```

Keterangan:
- `action` dan `subject` wajib dan harus termasuk nilai konstanta yang diizinkan project.
- `conditions` opsional; berupa object kondisi atau `null`.
- `inverted` opsional boolean; `true` menandakan aturan penolakan.
- `description` opsional, maksimal 255 karakter.

### 6.5 Update Permission

`PATCH /permissions/{id}`

Request body contoh:

```json
{
  "action": "update",
  "subject": "Book",
  "conditions": {
    "authorId": "$user.id"
  },
  "inverted": false,
  "description": "Mengubah data buku"
}
```

Semua field opsional. Kirim `conditions: null` untuk menghapus kondisi.

### 6.6 Delete Permission

`DELETE /permissions/{id}`

## 7. Customer API

Customer merupakan data pelanggan, bukan akun untuk autentikasi atau relasi role.

### 7.1 List Customers

`GET /customers`

### 7.2 Detail Customer

`GET /customers/{id}`

Mengambil detail customer beserta alamatnya.

### 7.3 Create Customer

`POST /customers`

Request body:

```json
{
  "name": "Pelanggan Contoh",
  "email": "customer@example.com",
  "phone": "081234567890"
}
```

### 7.4 Update Customer

`PUT /customers/{id}`

Request body (field opsional):

```json
{
  "name": "Nama Baru",
  "email": "newcustomer@example.com",
  "phone": "081234567891"
}
```

### 7.5 Delete Customer

`DELETE /customers/{id}`

Menggunakan soft delete (`deleted_at`), bukan menghapus permanen record.

## 8. Customer Address API

Prefix: `/customers/{customerId}/addresses`

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/customers/{customerId}/addresses` | List alamat customer |
| GET | `/customers/{customerId}/addresses/{id}` | Detail alamat |
| POST | `/customers/{customerId}/addresses` | Tambah alamat |
| PUT | `/customers/{customerId}/addresses/{id}` | Ubah alamat |
| DELETE | `/customers/{customerId}/addresses/{id}` | Hapus alamat |

Contoh body POST:

```json
{
  "recipientName": "Ilyas",
  "phone": "081234567890",
  "address": "Jl. Contoh No. 10",
  "city": "Tegal",
  "postalCode": "52100"
}
```

## 9. Endpoint CRUD Lain

Endpoint berikut juga ditemukan pada controller project:

| Resource | List | Detail | Create | Update | Delete |
|---|---|---|---|---|---|
| Books | `GET /books` | `GET /books/{id}` | `POST /books` | `PUT /books/{id}` | `DELETE /books/{id}` |
| Authors | `GET /authors` | `GET /authors/{id}` | `POST /authors` | `PUT /authors/{id}` | `DELETE /authors/{id}` |
| Publishers | `GET /publishers` | `GET /publishers/{id}` | `POST /publishers` | `PUT /publishers/{id}` | `DELETE /publishers/{id}` |
| Categories | `GET /categories` | `GET /categories/{id}` | `POST /categories` | `PUT /categories/{id}` | `DELETE /categories/{id}` |

Field request body untuk resource tersebut mengikuti DTO masing-masing.

## 10. Format Error dan Validasi

Project menggunakan exception NestJS seperti:

- `400 Bad Request` — input tidak valid atau operasi tidak dapat dilakukan.
- `404 Not Found` — resource atau relasi tidak ditemukan.
- `409 Conflict` — data duplikat atau role masih digunakan.

ID pada parameter route yang menggunakan `ParseUUIDPipe` harus berupa UUID yang valid. Validasi body mengikuti DTO dan `class-validator`.

## 11. Catatan Implementasi dan Batasan

1. Spesifikasi ini mendokumentasikan route yang ditemukan di controller, bukan hasil pengujian runtime/Postman.
2. Endpoint RBAC tersedia untuk CRUD Role, CRUD Permission, assign/revoke permission ke role, dan assign/revoke role ke user.
3. Source yang diperiksa belum menunjukkan `PermissionsGuard` dipasang pada controller atau didaftarkan sebagai global guard. Karena itu, jangan menganggap endpoint pengelolaan sudah terlindungi oleh permission sampai guard benar-benar diaktifkan.
4. Bentuk response detail untuk beberapa endpoint mengikuti service dan dapat berbeda antar resource; dokumentasi ini tidak mengarang contoh response yang belum diverifikasi.
5. Nilai valid `action` dan `subject` harus dilihat pada `src/permissions/permissions.constants.ts`.
6. Pastikan konfigurasi database, port, dan environment sesuai sebelum menjalankan API.

import "dotenv/config";
import { execSync } from "node:child_process";
import { Client } from "pg";

const assert = (cond: unknown, message: string) => {
  if (!cond) throw new Error(message);
};

const testDatabaseUrl = () => {
  const url = new URL(
    process.env.TEST_DATABASE_URL ||
      process.env.DATABASE_URL ||
      "postgresql://cargo:cargo@localhost:5432/cargo",
  );
  if (!process.env.TEST_DATABASE_URL) {
    const name = url.pathname.replace(/^\//, "") || "cargo";
    url.pathname = `/${name.endsWith("_test") ? name : `${name}_test`}`;
  }
  return url;
};

async function ensureDatabase(url: URL) {
  const dbName = url.pathname.replace(/^\//, "");
  const admin = new URL(url.toString());
  admin.pathname = "/postgres";
  const client = new Client({ connectionString: admin.toString() });
  await client.connect();
  const exists = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [dbName]);
  if (!exists.rowCount) {
    await client.query(`CREATE DATABASE "${dbName.replace(/"/g, "")}"`);
  }
  await client.end();
}

async function main() {
  const url = testDatabaseUrl();
  await ensureDatabase(url);
  process.env.DATABASE_URL = url.toString();

  execSync("npx prisma migrate deploy", {
    stdio: "inherit",
    env: process.env,
  });

  const { prisma } = await import("../src/db/prisma");
  const { app } = await import("../src/app");
  const { config } = await import("../src/config");
  const initialize = (await import("../src/initialize")).default;

  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE
      payments, notifications, invoices, shipments, packages, tariffs,
      routes, warehouses, customers, permissions, images, settings,
      admins, roles, last_codes
    RESTART IDENTITY CASCADE
  `);
  await initialize();

  const server = app.listen(0);
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("port алга");
  const base = `http://127.0.0.1:${address.port}`;

  const loginRes = await fetch(`${base}/admin/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      email: config.SUPER_ADMIN_EMAIL,
      password: config.SUPER_ADMIN_PASSWORD,
    }),
  });
  const login = (await loginRes.json()) as { accessToken?: string; message?: string };
  assert(loginRes.status === 200 && login.accessToken, `login ${loginRes.status} ${login.message}`);
  const auth = { authorization: `Bearer ${login.accessToken}`, "content-type": "application/json" };

  const api = async (path: string, init?: RequestInit) => {
    const res = await fetch(`${base}${path}`, {
      ...init,
      headers: { ...auth, ...(init?.headers || {}) },
    });
    const body = await res.json().catch(() => ({}));
    return { status: res.status, body };
  };

  const warehouses = await api("/admin/warehouses?page=1&limit=20");
  assert(warehouses.status === 200 && warehouses.body.count === 2, "агуулах 2 байх ёстой");
  const origin = warehouses.body.rows.find((row: { code: string }) => row.code === "CAN-GZ");
  const destination = warehouses.body.rows.find((row: { code: string }) => row.code === "ULN-UB");

  const routes = await api("/admin/routes/select");
  assert(routes.body.rows?.length === 1, "чиглэл seed");
  const routeId = routes.body.rows[0]._id;

  const customer = await api("/admin/customers", {
    method: "POST",
    body: JSON.stringify({
      firstName: "Бат",
      lastName: "Дорж",
      phone: "99112233",
      email: "bat@cargo.local",
      cargoCode: "CARGO-BAT01",
      city: "Улаанбаатар",
    }),
  });
  assert(customer.status === 200, `customer ${customer.status} ${customer.body.message}`);

  const pkg = await api("/admin/packages", {
    method: "POST",
    body: JSON.stringify({
      customer: customer.body._id,
      originWarehouse: origin._id,
      destinationWarehouse: destination._id,
      description: "Гутал",
      weightKg: 2,
      lengthCm: 40,
      widthCm: 30,
      heightCm: 20,
    }),
  });
  assert(pkg.status === 200, `package ${pkg.status} ${pkg.body.message}`);
  assert(pkg.body.volumetricWeightKg === 4.8, `volumetric ${pkg.body.volumetricWeightKg}`);
  assert(pkg.body.chargeableWeightKg === 4.8, `chargeable ${pkg.body.chargeableWeightKg}`);
  assert(pkg.body.freightAmount === 38.4, `freight ${pkg.body.freightAmount}`);
  assert(pkg.body.feesTotal === 2, `fees ${pkg.body.feesTotal}`);

  const shipment = await api("/admin/shipments", {
    method: "POST",
    body: JSON.stringify({ route: routeId, packageIds: [pkg.body._id] }),
  });
  assert(shipment.status === 200, `shipment ${shipment.status} ${shipment.body.message}`);

  const dispatched = await api(`/admin/shipments/${shipment.body._id}`, {
    method: "PUT",
    body: JSON.stringify({ status: "DISPATCHED" }),
  });
  assert(dispatched.status === 200, `dispatch ${dispatched.status} ${dispatched.body.message}`);

  const moved = await api(`/admin/packages/${pkg.body._id}`);
  assert(moved.body.status === "IN_TRANSIT", `status ${moved.body.status}`);

  const invoice = await api("/admin/invoices", {
    method: "POST",
    body: JSON.stringify({
      customer: customer.body._id,
      packageIds: [pkg.body._id],
    }),
  });
  assert(invoice.status === 200, `invoice ${invoice.status} ${invoice.body.message}`);
  assert(invoice.body.total === 40.4, `total ${invoice.body.total}`);
  assert(invoice.body.outstanding === 40.4, `outstanding ${invoice.body.outstanding}`);

  const payment = await api("/admin/payments", {
    method: "POST",
    body: JSON.stringify({
      invoice: invoice.body._id,
      amount: 40.4,
      method: "CASH",
    }),
  });
  assert(payment.status === 200, `payment ${payment.status} ${payment.body.message}`);
  assert(payment.body.invoice.status === "PAID", `paid ${payment.body.invoice.status}`);
  assert(payment.body.invoice.outstanding === 0, "үлдэгдэл 0");

  const over = await api("/admin/payments", {
    method: "POST",
    body: JSON.stringify({
      invoice: invoice.body._id,
      amount: 1,
      method: "CASH",
    }),
  });
  assert(over.status === 400, "илүү төлбөр тасрах ёстой");

  const dash = await api("/admin/dashboard");
  assert(dash.status === 200, "dashboard");
  assert(dash.body.packages.total === 1, "dashboard package");
  assert(dash.body.revenue === 40.4, `revenue ${dash.body.revenue}`);
  assert(dash.body.outstanding === 0, "dashboard outstanding");

  const notes = await api("/admin/notifications?page=1&limit=20");
  assert(notes.body.count >= 2, `мэдэгдэл ${notes.body.count}`);

  const customerView = await api(`/admin/customers/${customer.body._id}`);
  assert(customerView.body.outstanding === 0, "хэрэглэгчийн үлдэгдэл");

  console.log("ADMIN FLOW OK");
  server.close();
  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

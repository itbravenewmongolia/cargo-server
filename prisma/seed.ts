import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';
import { Pool } from 'pg';
import { ensureSystemData } from '../src/bootstrap/system-data';

const DEV_USERS = [
  { email: 'superadmin@cargo.local', password: 'DevOnly-SuperAdmin-123!', firstName: 'Sara', lastName: 'Admin', roles: ['SUPER_ADMIN'], warehouses: [] as string[] },
  { email: 'ops@cargo.local', password: 'DevOnly-OpsAdmin-123!', firstName: 'Omar', lastName: 'Ops', roles: ['OPERATIONS_ADMIN'], warehouses: [] as string[] },
  { email: 'finance@cargo.local', password: 'DevOnly-Finance-123!', firstName: 'Fatima', lastName: 'Finance', roles: ['FINANCE'], warehouses: [] as string[] },
  { email: 'cn.staff@cargo.local', password: 'DevOnly-Warehouse-123!', firstName: 'Chen', lastName: 'Wei', roles: ['WAREHOUSE_STAFF'], warehouses: ['CAN-GZ'] },
  { email: 'ub.staff@cargo.local', password: 'DevOnly-Warehouse-123!', firstName: 'Bold', lastName: 'Gan', roles: ['WAREHOUSE_STAFF'], warehouses: ['ULN-UB'] },
  { email: 'counter@cargo.local', password: 'DevOnly-Counter-123!', firstName: 'Nara', lastName: 'Counter', roles: ['COUNTER_STAFF'], warehouses: ['ULN-UB'] },
  { email: 'driver.user@cargo.local', password: 'DevOnly-Driver-123!', firstName: 'Dorj', lastName: 'Driver', roles: ['DRIVER'], warehouses: ['ULN-UB'] },
];

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed development credentials in production');
  }
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  await ensureSystemData(prisma);

  const guangzhou = await prisma.warehouse.upsert({
    where: { code: 'CAN-GZ' },
    update: {},
    create: {
      code: 'CAN-GZ',
      name: 'Guangzhou Origin Warehouse',
      countryCode: 'CN',
      city: 'Guangzhou',
      addressLine1: '88 Xingang Road',
      addressLine2: 'Warehouse A',
      postalCode: '510000',
      timezone: 'Asia/Shanghai',
      type: 'ORIGIN',
      phone: '+86-20-0000-0000',
    },
  });
  const ulaanbaatar = await prisma.warehouse.upsert({
    where: { code: 'ULN-UB' },
    update: {},
    create: {
      code: 'ULN-UB',
      name: 'Ulaanbaatar Destination Warehouse',
      countryCode: 'MN',
      city: 'Ulaanbaatar',
      addressLine1: '21 Peace Avenue',
      postalCode: '14200',
      timezone: 'Asia/Ulaanbaatar',
      type: 'DESTINATION',
      phone: '+976-11-000-000',
    },
  });
  await prisma.warehouseLocation.upsert({
    where: { warehouseId_code: { warehouseId: ulaanbaatar.id, code: 'A-01' } },
    update: {},
    create: { warehouseId: ulaanbaatar.id, code: 'A-01', zone: 'A', shelf: '01' },
  });

  const route = await prisma.route.upsert({
    where: { code: 'CN-MN' },
    update: {},
    create: {
      code: 'CN-MN',
      name: 'Guangzhou to Ulaanbaatar',
      originCountry: 'CN',
      destinationCountry: 'MN',
      originWarehouseId: guangzhou.id,
      destinationWarehouseId: ulaanbaatar.id,
      estimatedTransitDays: 7,
    },
  });
  await prisma.tariff.upsert({
    where: { code: 'CN-MN-STD' },
    update: {},
    create: {
      code: 'CN-MN-STD',
      name: 'China to Mongolia standard',
      routeId: route.id,
      originCountry: 'CN',
      destinationCountry: 'MN',
      serviceType: 'STANDARD',
      currency: 'USD',
      volumetricDivisor: 5000,
      chargeableWeightBasis: 'GREATER_OF',
      minimumCharge: '8.00',
      rules: { create: [{ minWeightKg: '0', pricePerKg: '8.50', flatFee: '0', sortOrder: 0 }] },
    },
  });
  await prisma.vehicle.upsert({
    where: { plateNumber: 'DEV-0001' },
    update: {},
    create: { plateNumber: 'DEV-0001', type: 'TRUCK', capacityKg: '8000' },
  });

  for (const account of DEV_USERS) {
    const passwordHash = await argon2.hash(account.password);
    const roles = await prisma.role.findMany({ where: { code: { in: account.roles } } });
    const user = await prisma.user.upsert({
      where: { email: account.email },
      update: { passwordHash, status: 'ACTIVE' },
      create: {
        email: account.email,
        passwordHash,
        type: 'STAFF',
        status: 'ACTIVE',
        firstName: account.firstName,
        lastName: account.lastName,
        roles: { create: roles.map((role) => ({ roleId: role.id })) },
      },
    });
    for (const code of account.warehouses) {
      const warehouse = code === 'CAN-GZ' ? guangzhou : ulaanbaatar;
      await prisma.userWarehouseAccess.upsert({
        where: { userId_warehouseId: { userId: user.id, warehouseId: warehouse.id } },
        update: {},
        create: { userId: user.id, warehouseId: warehouse.id },
      });
    }
  }

  const driverUser = await prisma.user.findUniqueOrThrow({ where: { email: 'driver.user@cargo.local' } });
  await prisma.driver.upsert({
    where: { licenseNumber: 'DEV-LIC-1' },
    update: {},
    create: { fullName: 'Dorj Driver', licenseNumber: 'DEV-LIC-1', phone: '+976-9900-0000', userId: driverUser.id },
  });

  const customers = [
    { email: 'anu@cargo.local', password: 'DevOnly-Customer-123!', firstName: 'Anu', lastName: 'Bolor' },
    { email: 'bat@cargo.local', password: 'DevOnly-Customer-123!', firstName: 'Bat', lastName: 'Erdene' },
  ];
  const customerRole = await prisma.role.findUniqueOrThrow({ where: { code: 'CUSTOMER' } });
  for (const account of customers) {
    const existing = await prisma.user.findUnique({ where: { email: account.email } });
    if (existing) continue;
    const user = await prisma.user.create({
      data: {
        email: account.email,
        passwordHash: await argon2.hash(account.password),
        type: 'CUSTOMER',
        firstName: account.firstName,
        lastName: account.lastName,
        roles: { create: { roleId: customerRole.id } },
        notificationPreferences: {
          create: [
            { channel: 'IN_APP', enabled: true },
            { channel: 'PUSH', enabled: true },
            { channel: 'SMS', enabled: false },
            { channel: 'EMAIL', enabled: true },
          ],
        },
      },
    });
    const customer = await prisma.customer.create({
      data: { userId: user.id, displayName: `${account.firstName} ${account.lastName}`, email: account.email },
    });
    await prisma.customerCargoCode.create({
      data: { customerId: customer.id, warehouseId: guangzhou.id, code: `CARGO-DEV${account.firstName.toUpperCase()}01` },
    });
  }

  console.log('Development seed completed. Passwords are development-only and must not be used in production.');
  await prisma.$disconnect();
  await pool.end();
}

main().catch(async (error) => {
  console.error(error);
  process.exit(1);
});

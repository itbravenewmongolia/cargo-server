import { prisma } from "./prisma";

type RowData = Record<string, any>;
type Methods = Record<string, (this: any, ...args: any[]) => any>;

const delegates: Record<string, () => any> = {
  Admin: () => prisma.admin,
  Role: () => prisma.role,
  Permission: () => prisma.permission,
  Customer: () => prisma.customer,
  Warehouse: () => prisma.warehouse,
  Route: () => prisma.route,
  Tariff: () => prisma.tariff,
  Package: () => prisma.package,
  Shipment: () => prisma.shipment,
  Invoice: () => prisma.invoice,
  Payment: () => prisma.payment,
  Notification: () => prisma.notification,
  Setting: () => prisma.setting,
  Image: () => prisma.image,
  LastCode: () => prisma.lastCode,
};

const REF_FIELDS = new Set([
  "customer",
  "originWarehouse",
  "currentWarehouse",
  "destinationWarehouse",
  "shipment",
  "tariff",
  "route",
  "invoice",
  "role",
  "recordedBy",
  "createdBy",
  "deletedBy",
  "updatedBy",
]);

const present = (row: RowData | null, hide: string[] = []) => {
  if (!row) return null;
  const data: RowData = { ...row, _id: row.id, id: row.id };
  for (const key of hide) delete data[key];
  return data;
};

const scalar = (key: string, value: any) => {
  if (value && typeof value === "object" && !Array.isArray(value) && "_id" in value && REF_FIELDS.has(key)) {
    return value._id;
  }
  if ((key === "warehouseIds" || key === "packageIds") && Array.isArray(value)) {
    return value.map((item) =>
      item && typeof item === "object" && "_id" in item ? item._id : item,
    );
  }
  return value;
};

const prepare = (name: string, data: RowData) => {
  const source: RowData = {};
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined || key === "_id" || key === "id") continue;
    source[key] = scalar(key, value);
  }
  if (name === "Invoice" && Array.isArray(source.lines)) {
    source.packageIds = [
      ...new Set(
        source.lines
          .map((line: any) => scalar("customer", line?.package))
          .filter((id: unknown) => typeof id === "string"),
      ),
    ];
  }
  return source;
};

const translateLeaf = (value: any): any => {
  if (value instanceof Date || Array.isArray(value) || value === null) return value;
  if (value && typeof value === "object") {
    if ("$regex" in value) {
      const text = String(value.$regex).replace(/\\(.)/g, "$1");
      return { contains: text, mode: "insensitive" };
    }
    const out: RowData = {};
    if ("$in" in value) out.in = value.$in;
    if ("$nin" in value) out.notIn = value.$nin;
    if ("$ne" in value) out.not = value.$ne;
    if ("$gt" in value) out.gt = value.$gt;
    if ("$gte" in value) out.gte = value.$gte;
    if ("$lt" in value) out.lt = value.$lt;
    if ("$lte" in value) out.lte = value.$lte;
    if (Object.keys(out).length) return out;
  }
  return value;
};

const translate = (filter: any): any => {
  if (!filter || typeof filter !== "object") return {};
  const where: RowData = {};
  for (const [key, value] of Object.entries(filter)) {
    if (value === undefined) continue;
    if (key === "$or") where.OR = (value as any[]).map(translate);
    else if (key === "$and") where.AND = (value as any[]).map(translate);
    else if (key === "_id") where.id = translateLeaf(value);
    else if (key === "lines.package") {
      const leaf = translateLeaf(value);
      if (leaf && typeof leaf === "object" && "in" in leaf) where.packageIds = { hasSome: leaf.in };
      else where.packageIds = { has: leaf };
    } else where[key] = translateLeaf(value);
  }
  return where;
};

const translateSort = (spec: Record<string, number> | undefined) => {
  if (!spec) return undefined;
  return Object.entries(spec).map(([key, dir]) => ({
    [key === "_id" ? "id" : key]: dir === -1 ? "desc" : "asc",
  }));
};

const unwrapSet = (patch: RowData) => {
  if (patch && typeof patch === "object" && patch.$set) return patch.$set;
  return patch;
};

type Populate = { path: string; select?: string; model?: string };

const normalizePopulate = (spec: any): Populate[] => {
  const list = Array.isArray(spec) ? spec : [spec];
  return list
    .filter(Boolean)
    .map((item) => (typeof item === "string" ? { path: item } : item));
};

const modelOfPath = (path: string, explicit?: string) => {
  if (explicit) return explicit;
  const head = path.split(".")[0];
  const known: Record<string, string> = {
    customer: "Customer",
    originWarehouse: "Warehouse",
    currentWarehouse: "Warehouse",
    destinationWarehouse: "Warehouse",
    shipment: "Shipment",
    tariff: "Tariff",
    route: "Route",
    invoice: "Invoice",
    role: "Role",
    recordedBy: "Admin",
    createdBy: "Admin",
    warehouseIds: "Warehouse",
    packageIds: "Package",
  };
  return known[head] || head;
};

const pick = (row: RowData, fields: string[] | null, populated: string[]) => {
  if (!fields) return row;
  const keys = new Set(["_id", "id", ...fields, ...populated.map((path) => path.split(".")[0])]);
  const out: RowData = {};
  for (const key of keys) if (key in row) out[key] = row[key];
  return out;
};

async function attachPopulate(rows: RowData[], specs: Populate[], hide: string[]) {
  for (const spec of specs) {
    const modelName = modelOfPath(spec.path, spec.model);
    const delegate = delegates[modelName]?.();
    if (!delegate) continue;
    const ids = new Set<string>();
    for (const row of rows) {
      if (spec.path === "lines.package") {
        for (const line of row.lines || []) {
          const id = typeof line?.package === "string" ? line.package : line?.package?._id;
          if (id) ids.add(String(id));
        }
      } else if (spec.path === "warehouseIds" || spec.path === "packageIds") {
        for (const id of row[spec.path] || []) {
          const value = typeof id === "string" ? id : id?._id;
          if (value) ids.add(String(value));
        }
      } else {
        const value = row[spec.path];
        const id = typeof value === "string" ? value : value?._id;
        if (id) ids.add(String(id));
      }
    }
    if (!ids.size) continue;
    const found = await delegate.findMany({ where: { id: { in: [...ids] } } });
    const byId = new Map(found.map((item: any) => [item.id, present(item, hide)]));
    const fields = spec.select?.split(/\s+/).filter(Boolean) || null;
    for (const row of rows) {
      const asObject = (id: string) => {
        const doc = byId.get(id);
        if (!doc) return id;
        return fields ? pick(doc, fields, []) : doc;
      };
      if (spec.path === "lines.package" && Array.isArray(row.lines)) {
        row.lines = row.lines.map((line: any) => {
          const id = typeof line?.package === "string" ? line.package : line?.package?._id;
          return id ? { ...line, package: asObject(String(id)) } : line;
        });
      } else if (spec.path === "warehouseIds" || spec.path === "packageIds") {
        row[spec.path] = (row[spec.path] || []).map((id: any) =>
          asObject(String(typeof id === "string" ? id : id?._id)),
        );
      } else if (row[spec.path]) {
        const id = typeof row[spec.path] === "string" ? row[spec.path] : row[spec.path]?._id;
        if (id) row[spec.path] = asObject(String(id));
      }
    }
  }
}

const wrap = (data: RowData, name: string, options?: { hide?: string[]; methods?: Methods }) => {
  const hide = options?.hide || [];
  const bag: RowData = {
    data,
    set(patch: RowData) {
      Object.assign(data, unwrapSet(patch));
      return proxy;
    },
    async save() {
      const delegate = delegates[name]();
      const payload = prepare(name, data);
      const saved = data._id
        ? await delegate.update({ where: { id: data._id }, data: payload })
        : await delegate.create({ data: payload });
      Object.assign(data, present(saved, data.password ? [] : hide));
      if (data.password === undefined && hide.includes("password")) delete data.password;
      return proxy;
    },
    toObject() {
      const copy = { ...data };
      if (!options?.hide || hide.includes("password")) delete copy.password;
      return copy;
    },
    toJSON() {
      const copy = { ...data };
      delete copy.password;
      return copy;
    },
  };
  const proxy = new Proxy(bag, {
    get(target, prop) {
      if (prop === "data") return target.data;
      if (prop in target) return target[prop as string];
      return data[prop as string];
    },
    set(target, prop, value) {
      if (prop in target && prop !== "data") {
        target[prop as string] = value;
        return true;
      }
      data[prop as string] = value;
      return true;
    },
  });
  for (const [key, fn] of Object.entries(options?.methods || {})) {
    bag[key] = fn.bind(proxy);
  }
  return proxy;
};

class Query {
  private orderBy?: Record<string, number>;
  private offset?: number;
  private take?: number;
  private fields: string[] | null = null;
  private includeHidden = false;
  private populates: Populate[] = [];
  private asLean = false;

  constructor(
    private name: string,
    private where: any,
    private mode: "one" | "many",
    private options?: { hide?: string[] },
  ) {}

  sort(spec: Record<string, number>) {
    this.orderBy = spec;
    return this;
  }
  skip(n: number) {
    this.offset = n;
    return this;
  }
  limit(n: number) {
    this.take = n;
    return this;
  }
  select(spec: string) {
    if (spec.trim() === "+password") this.includeHidden = true;
    else this.fields = spec.split(/\s+/).filter(Boolean);
    return this;
  }
  populate(spec: any) {
    this.populates = normalizePopulate(spec);
    return this;
  }
  lean() {
    this.asLean = true;
    return this;
  }
  then(resolve: any, reject: any) {
    return this.exec().then(resolve, reject);
  }

  private hide() {
    if (this.includeHidden) return [];
    return this.options?.hide || [];
  }

  async exec() {
    const delegate = delegates[this.name]();
    const args: RowData = { where: translate(this.where) };
    const orderBy = translateSort(this.orderBy);
    if (orderBy) args.orderBy = orderBy;
    if (this.offset) args.skip = this.offset;
    if (this.take) args.take = this.take;

    if (this.mode === "one") {
      const row = await delegate.findFirst(args);
      if (!row) return null;
      const data = present(row, this.hide()) as RowData;
      await attachPopulate([data], this.populates, this.hide());
      const picked = pick(data, this.fields, this.populates.map((item) => item.path));
      return this.asLean ? picked : wrap(picked, this.name, this.options);
    }

    const rows = await delegate.findMany(args);
    const data = rows.map((row: any) => present(row, this.hide()) as RowData);
    await attachPopulate(data, this.populates, this.hide());
    const picked = data.map((row: RowData) =>
      pick(row, this.fields, this.populates.map((item) => item.path)),
    );
    return this.asLean ? picked : picked.map((row: RowData) => wrap(row, this.name, this.options));
  }
}

export const defineModel = (
  name: string,
  options?: { hide?: string[]; methods?: Methods },
) => {
  const Model = function Model(this: unknown, data?: RowData) {
    return wrap({ ...(data || {}) }, name, options);
  } as any;

  Model.find = (where?: any) => new Query(name, where, "many", options);
  Model.findOne = (where?: any) => new Query(name, where, "one", options);
  Model.create = async (data: RowData) => {
    const saved = await delegates[name]().create({ data: prepare(name, data) });
    return wrap(present(saved, options?.hide) as RowData, name, options);
  };
  Model.countDocuments = (where?: any) =>
    delegates[name]().count({ where: translate(where) });
  Model.exists = async (where?: any) => {
    const row = await delegates[name]().findFirst({
      where: translate(where),
      select: { id: true },
    });
    return row ? { _id: row.id } : null;
  };
  Model.updateMany = (where: any, update: any) =>
    delegates[name]().updateMany({
      where: translate(where),
      data: prepare(name, unwrapSet(update)),
    });
  Model.deleteMany = (where: any) =>
    delegates[name]().deleteMany({ where: translate(where) });
  Model.insertMany = (rows: RowData[]) =>
    delegates[name]().createMany({ data: rows.map((row) => prepare(name, row)) });
  Model.aggregate = async (pipeline: any[]) => {
    const match = pipeline.find((step) => step.$match)?.$match ?? {};
    const group = pipeline.find((step) => step.$group)?.$group;
    const delegate = delegates[name]();
    if (
      group &&
      typeof group._id === "string" &&
      group._id.startsWith("$") &&
      group.count?.$sum === 1
    ) {
      const field = group._id.slice(1);
      const grouped = await delegate.groupBy({
        by: [field],
        where: translate(match),
        _count: { _all: true },
        orderBy: { [field]: "asc" },
      });
      return grouped.map((row: any) => ({ [field]: row[field], count: row._count._all }));
    }
    if (group && group._id === null && group.total?.$sum) {
      const field = String(group.total.$sum).replace(/^\$/, "");
      const agg = await delegate.aggregate({
        where: translate(match),
        _sum: { [field]: true },
      });
      return [{ total: Number(agg._sum?.[field] ?? 0) }];
    }
    return [];
  };
  return Model;
};

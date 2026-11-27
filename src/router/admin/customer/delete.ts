import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Customer } from "../../../model/Customer";
import { Invoice } from "../../../model/Invoice";
import { Package } from "../../../model/Package";
import { NotfoundError, ValidationError } from "../../../utils/error-handlers";

export const customerDeleteRouter = Router().delete(
  "/:id",
  auth,
  requirePermission(PERMISSION_CODE.CUSTOMER, "isRemove"),
  async (req: Request, res: Response, next: NextFunction) => {
    const customer = await Customer.findOne({
      _id: req.params.id,
      deletedAt: null,
    });
    if (!customer) return next(new NotfoundError("Хэрэглэгч олдсонгүй."));

    const [packages, invoices] = await Promise.all([
      Package.exists({ customer: customer._id, deletedAt: null }),
      Invoice.exists({
        customer: customer._id,
        deletedAt: null,
        status: { $ne: "VOID" },
      }),
    ]);
    if (packages || invoices) {
      return next(new ValidationError("Ачаа эсвэл нэхэмжлэлтэй хэрэглэгчийг устгахгүй."));
    }

    customer.set({ deletedAt: new Date(), deletedBy: req.admin?._id });
    await customer.save();
    res.status(200).json({ success: true });
  },
);

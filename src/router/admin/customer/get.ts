import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Customer } from "../../../model/Customer";
import { customerBalance } from "../../../utils/cargo-links";
import { NotfoundError } from "../../../utils/error-handlers";

export const customerGetRouter = Router().get(
  "/:id",
  auth,
  requirePermission(PERMISSION_CODE.CUSTOMER, "isRead"),
  async (req: Request, res: Response, next: NextFunction) => {
    const customer = await Customer.findOne({
      _id: req.params.id,
      deletedAt: null,
    }).lean();
    if (!customer) return next(new NotfoundError("Хэрэглэгч олдсонгүй."));

    const outstanding = await customerBalance(String(customer._id));
    res.status(200).json({ ...customer, outstanding });
  },
);

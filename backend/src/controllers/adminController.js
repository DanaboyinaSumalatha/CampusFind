import { Item } from "../models/Item.js";
import { Claim } from "../models/Claim.js";
import { User } from "../models/User.js";

export async function listAdminItems(request, response) {
  const filter = {};
  if (request.validated.query.status) filter.status = request.validated.query.status;
  const items = await Item.find(filter).populate("owner", "name email").sort({ createdAt: -1 });
  response.json({ data: items });
}

export async function dashboardStats(_request, response) {
  const [lostItems, foundItems, totalReports, pendingClaims, totalClaims, totalStudents] = await Promise.all([
    Item.countDocuments({ status: "Lost" }),
    Item.countDocuments({ status: "Found" }),
    Item.countDocuments(),
    Claim.countDocuments({ status: "Pending" }),
    Claim.countDocuments(),
    User.countDocuments({ role: "student" }),
  ]);
  response.json({
    data: {
      lostItems,
      foundItems,
      totalReports,
      pendingClaims,
      totalClaims,
      totalStudents,
    },
  });
}

export async function studentDashboardStats(request, response) {
  const [lostItems, foundItems, myReports, myPendingClaims] = await Promise.all([
    Item.countDocuments({ status: "Lost" }),
    Item.countDocuments({ status: "Found" }),
    Item.countDocuments({ owner: request.user.id }),
    Claim.countDocuments({ user: request.user.id, status: "Pending" }),
  ]);
  response.json({
    data: {
      lostItems,
      foundItems,
      myReports,
      myPendingClaims,
    },
  });
}

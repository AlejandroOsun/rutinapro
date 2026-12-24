import { NOT_ADMIN_ERR_MSG, UNAUTHED_ERR_MSG } from "@shared/const";
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { TrpcContext } from "./context";

const t = initTRPC.context<TrpcContext>().create({ transformer: superjson });
export const router = t.router;
export const publicProcedure = t.procedure;
const requireUser = t.middleware(async opts => {
  const user = opts.ctx.user;
  if (!user) throw new TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  return opts.next({ ctx: { ...opts.ctx, user } });
});
export const protectedProcedure = t.procedure.use(requireUser);
export const adminProcedure = t.procedure.use(t.middleware(async opts => {
  const user = opts.ctx.user;
  if (!user || user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
  return opts.next({ ctx: { ...opts.ctx, user } });
}));

export const staffSessionProcedure = t.procedure.use(t.middleware(async opts => {
  const staff = opts.ctx.staff;
  if (!staff) throw new TRPCError({ code: "UNAUTHORIZED", message: "Inicia sesión para continuar." });
  return opts.next({ ctx: { ...opts.ctx, staff } });
}));
export const staffMutationProcedure = staffSessionProcedure.use(t.middleware(async opts => {
  const staff = opts.ctx.staff;
  const supplied = opts.ctx.req.header("x-rutinapro-csrf");
  if (!staff || !supplied || supplied !== staff.csrfToken) throw new TRPCError({ code: "FORBIDDEN", message: "La sesión ha caducado. Recarga la página e inténtalo de nuevo." });
  return opts.next({ ctx: { ...opts.ctx, staff } });
}));
export const staffProcedure = staffMutationProcedure.use(t.middleware(async opts => {
  const staff = opts.ctx.staff;
  if (!staff) throw new TRPCError({ code: "UNAUTHORIZED" });
  if (staff.mustChangePassword) throw new TRPCError({ code: "FORBIDDEN", message: "Cambia tu contraseña temporal antes de continuar." });
  return opts.next({ ctx: { ...opts.ctx, staff } });
}));
export const staffAdminProcedure = staffProcedure.use(t.middleware(async opts => {
  const staff = opts.ctx.staff;
  if (!staff || staff.role !== "admin") throw new TRPCError({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
  return opts.next({ ctx: { ...opts.ctx, staff } });
}));

import "server-only";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";
import { AdminUser, Notification } from "@/models";
import type { NotificationType } from "@/models/enums";
import { canReviewContent, type PermissionActor } from "@/lib/auth/permissions";
import { isObjectId } from "@/lib/utils/object-id";

export const NOTIFICATIONS_PAGE_SIZE = 15;

type NotificationDraft = {
  recipientId: Types.ObjectId;
  actorId: Types.ObjectId | null;
  type: NotificationType;
  title: string;
  message: string;
  link: string | null;
  entityType: string | null;
  entityId: Types.ObjectId | null;
};

/**
 * درج اعلان‌ها به‌صورت best-effort: اعلان رویدادی کمکی است و شکست آن نباید
 * عملیات اصلی (که پیش‌تر با Audit ثبت شده) را ناموفق نشان دهد.
 */
async function insertNotifications(drafts: NotificationDraft[]): Promise<void> {
  if (drafts.length === 0) return;
  try {
    await connectDB();
    await Notification.insertMany(
      drafts.map((d) => ({ ...d, title: d.title.slice(0, 160), message: d.message.slice(0, 1000) })),
      { ordered: false },
    );
  } catch (e) {
    console.error("[notifications] insert failed:", e instanceof Error ? e.message : "unknown error");
  }
}

type ReviewerLean = {
  _id: Types.ObjectId;
  role: PermissionActor["role"];
  permissions?: PermissionActor["permissions"];
};

/** شناسه کاربران فعالی که اجازه بررسی خبر دارند (به‌جز خود اقدام‌کننده). */
async function newsReviewerIds(excludeId: string): Promise<Types.ObjectId[]> {
  await connectDB();
  const users = await AdminUser.find({ isActive: true })
    .select("_id role permissions")
    .lean<ReviewerLean[]>();
  return users
    .filter(
      (u) =>
        u._id.toString() !== excludeId &&
        canReviewContent({ id: u._id.toString(), role: u.role, permissions: u.permissions ?? [] }, "NEWS"),
    )
    .map((u) => u._id);
}

/** اعلان ارسال خبر برای بررسی به همه بررسی‌کنندگان فعال (ویرایشگر/مدیر ارشد/مدیر دارای مجوز خبر). */
export async function notifyNewsSubmitted(params: {
  actorId: string;
  actorUsername: string;
  newsId: string;
  title: string;
}): Promise<void> {
  if (!isObjectId(params.actorId) || !isObjectId(params.newsId)) return;
  const recipients = await newsReviewerIds(params.actorId);
  if (recipients.length === 0) return;
  const entityId = new Types.ObjectId(params.newsId);
  await insertNotifications(
    recipients.map((recipientId) => ({
      recipientId,
      actorId: new Types.ObjectId(params.actorId),
      type: "NEWS_SUBMITTED" as const,
      title: "خبر در انتظار بررسی",
      message: `${params.actorUsername} خبر «${params.title}» را برای بررسی ارسال کرد.`,
      link: `/admin/news/${params.newsId}`,
      entityType: "News",
      entityId,
    })),
  );
}

/** اعلان نتیجه بررسی (انتشار/رد/درخواست اصلاح) به نویسنده خبر؛ اگر بررسی‌کننده خود نویسنده باشد اعلانی ساخته نمی‌شود. */
export async function notifyNewsReviewed(params: {
  actorId: string;
  actorUsername: string;
  newsId: string;
  title: string;
  authorId: string;
  decision: "APPROVE" | "REJECT" | "REQUEST_CHANGES";
  note?: string;
}): Promise<void> {
  if (params.authorId === params.actorId) return;
  if (!isObjectId(params.actorId) || !isObjectId(params.newsId) || !isObjectId(params.authorId)) return;

  let type: NotificationType;
  let title: string;
  let message: string;
  if (params.decision === "APPROVE") {
    type = "NEWS_PUBLISHED";
    title = "خبر شما منتشر شد";
    message = `خبر «${params.title}» توسط ${params.actorUsername} تأیید و منتشر شد.`;
  } else if (params.decision === "REJECT") {
    type = "NEWS_REJECTED";
    title = "خبر شما رد شد";
    message = `خبر «${params.title}» توسط ${params.actorUsername} رد شد.${params.note ? ` دلیل: ${params.note}` : ""}`;
  } else {
    type = "CHANGES_REQUESTED";
    title = "درخواست اصلاح خبر";
    message = `${params.actorUsername} برای خبر «${params.title}» اصلاحاتی درخواست کرد.${params.note ? ` یادداشت: ${params.note}` : ""}`;
  }

  await insertNotifications([
    {
      recipientId: new Types.ObjectId(params.authorId),
      actorId: new Types.ObjectId(params.actorId),
      type,
      title,
      message,
      link: `/admin/news/${params.newsId}`,
      entityType: "News",
      entityId: new Types.ObjectId(params.newsId),
    },
  ]);
}

export type NotificationItem = {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  link: string | null;
  readAt: Date | null;
  createdAt: Date;
  actor: { username: string } | null;
  entityType: string | null;
  entityId: string | null;
};

type LeanNotification = {
  _id: Types.ObjectId;
  actorId: Types.ObjectId | null;
  type: NotificationType;
  title: string;
  message: string;
  link: string | null;
  readAt: Date | null;
  createdAt: Date;
  entityType: string | null;
  entityId: Types.ObjectId | null;
};

export async function countUnreadNotifications(recipientId: string): Promise<number> {
  if (!isObjectId(recipientId)) return 0;
  await connectDB();
  return Notification.countDocuments({ recipientId: new Types.ObjectId(recipientId), readAt: null });
}

export async function listNotifications(
  recipientId: string,
  params: { unreadOnly?: boolean; page: number },
): Promise<{ items: NotificationItem[]; total: number; unreadCount: number }> {
  if (!isObjectId(recipientId)) return { items: [], total: 0, unreadCount: 0 };
  await connectDB();
  const rid = new Types.ObjectId(recipientId);
  const filter = { recipientId: rid, ...(params.unreadOnly ? { readAt: null } : {}) };
  const [total, unreadCount, docs] = await Promise.all([
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipientId: rid, readAt: null }),
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((params.page - 1) * NOTIFICATIONS_PAGE_SIZE)
      .limit(NOTIFICATIONS_PAGE_SIZE)
      .select("actorId type title message link readAt createdAt entityType entityId")
      .lean<LeanNotification[]>(),
  ]);

  const actorIds = Array.from(new Set(docs.filter((d) => d.actorId).map((d) => d.actorId!.toString())));
  const actors =
    actorIds.length > 0
      ? await AdminUser.find({ _id: { $in: actorIds } })
          .select("username")
          .lean<Array<{ _id: Types.ObjectId; username: string }>>()
      : [];
  const usernameById = new Map(actors.map((a) => [a._id.toString(), a.username]));

  return {
    total,
    unreadCount,
    items: docs.map((d) => ({
      id: d._id.toString(),
      type: d.type,
      title: d.title,
      message: d.message,
      link: d.link,
      readAt: d.readAt,
      createdAt: d.createdAt,
      actor: d.actorId ? { username: usernameById.get(d.actorId.toString()) ?? "" } : null,
      entityType: d.entityType,
      entityId: d.entityId ? d.entityId.toString() : null,
    })),
  };
}

/** علامت‌گذاری یک اعلان به‌عنوان خوانده‌شده؛ فقط برای اعلان‌های خود کاربر مجاز است. */
export async function markNotificationRead(recipientId: string, id: string): Promise<boolean> {
  if (!isObjectId(recipientId) || !isObjectId(id)) return false;
  await connectDB();
  const res = await Notification.updateOne(
    { _id: new Types.ObjectId(id), recipientId: new Types.ObjectId(recipientId), readAt: null },
    { $set: { readAt: new Date() } },
  );
  return res.matchedCount > 0;
}

export async function markAllNotificationsRead(recipientId: string): Promise<number> {
  if (!isObjectId(recipientId)) return 0;
  await connectDB();
  const res = await Notification.updateMany(
    { recipientId: new Types.ObjectId(recipientId), readAt: null },
    { $set: { readAt: new Date() } },
  );
  return res.modifiedCount;
}

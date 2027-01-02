import React from "react";
import { HiOutlineDocumentText } from "react-icons/hi2";
import { useFormatter, useTranslations } from "next-intl";
import { Avatar } from "@/components/ui/Avatar";
import { safeHttpUrl } from "@/lib/safe-url";

import { Message } from "@/types/inbox";

/**
 * `isLoading` used to be here, guarding a "Loading messages..." line at the
 * top of the list and negated again around the empty state. The one caller
 * never passed it, because Inbox renders its own loading line above this
 * component rather than inside it, so the first block never appeared and the
 * negation in the second was always true.
 */
interface MessageListProps {
  messages: Message[];
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  userAvatar?: string | null;
  userName?: string;
  themAvatar?: string | null;
  themName?: string;
}

export function MessageList({
  messages,
  messagesEndRef,
  userAvatar,
  userName,
  themAvatar,
  themName,
}: MessageListProps) {
  const t = useTranslations("App.hiring.inbox");
  const format = useFormatter();
  const time = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? ""
      : format.dateTime(date, {
          hour: "2-digit",
          minute: "2-digit",
          // The reader's own clock, not the site's: this is a conversation.
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        });
  };
  return (
    <div className="flex-1 overflow-y-auto px-4 md:px-6 py-6 space-y-4 bg-gray-50 custom-scrollbar">
      {messages.map((msg) => (
        <div
          key={msg.id}
          className={`flex gap-3 ${msg.sender === "me" ? "justify-end" : "justify-start"}`}
        >
          {msg.sender === "them" && (
            <Avatar
              src={themAvatar}
              name={themName ?? t("them")}
              size={32}
              className="mt-1 bg-gray-200 text-gray-700"
            />
          )}

          <div
            className={`max-w-[85%] md:max-w-[70%] rounded-2xl px-4 py-3 shadow-sm ${
              msg.sender === "me"
                ? "bg-primary text-white rounded-br-sm"
                : "bg-white text-gray-800 border border-gray-200 rounded-bl-sm"
            }`}
          >
            <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
              {msg.text}
            </p>
            {safeHttpUrl(msg.attachmentUrl) && (
              <div className="mt-3">
                <a
                  href={safeHttpUrl(msg.attachmentUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex items-center gap-2.5 p-2.5 rounded-lg border transition-all text-xs font-medium ${
                    msg.sender === "me"
                      ? "bg-white/10 hover:bg-white/20 border-white/10 text-white"
                      : "bg-gray-50 hover:bg-gray-100 border-gray-200 text-primary"
                  }`}
                >
                  <HiOutlineDocumentText className="w-4 h-4 shrink-0" />
                  <span className="truncate flex-1">
                    {msg.attachmentName || t("viewAttachment")}
                  </span>
                </a>
              </div>
            )}
            {/* An arbitrary value on purpose, and the unit is the point:
                0.625rem is the same 10px at 100%, but a px timestamp is the
                one string in a thread the accessibility text-size setting
                cannot reach, so at Extra Large every other line in the bubble
                would grow around a time that stayed small. text-xs scales too
                and is the tidier class, but it would also enlarge the
                timestamp for every reader at 100%, which is a different
                decision from this one. */}
            <p
              className={`text-[0.625rem] mt-1.5 ${
                msg.sender === "me" ? "text-white/70" : "text-gray-400"
              }`}
            >
              {time(msg.timestamp)}
            </p>
          </div>

          {msg.sender === "me" && (
            <Avatar
              src={userAvatar}
              name={userName ?? t("you")}
              size={32}
              className="mt-1 bg-primary/20 text-primary border border-primary/10"
            />
          )}
        </div>
      ))}
      <div ref={messagesEndRef} />

      {messages.length === 0 && (
        <div className="flex items-center justify-center py-12">
          <p className="text-sm text-gray-400">
            {t("noMessagesYet")}
          </p>
        </div>
      )}
    </div>
  );
}

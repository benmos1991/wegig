import React from 'react';
import { Avatar } from '@/components/ui/avatar';
import { User } from 'lucide-react';
import { motion } from 'framer-motion';

export default function MessageBubble({ message, isOwn, senderProfile }) {
  const isSystem = message.type === 'system';

  if (isSystem) {
    return (
      <div className="flex justify-center my-4">
        <div className="bg-gray-100 text-gray-600 text-xs px-4 py-2 rounded-full">
          {message.message}
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex gap-2 mb-4 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}
    >
      {/* Avatar */}
      {!isOwn && (
        <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden flex-shrink-0">
          {senderProfile?.profile_image ? (
            <img src={senderProfile.profile_image} alt="" className="w-full h-full object-cover" />
          ) : (
            <User className="w-4 h-4 text-gray-500" />
          )}
        </div>
      )}

      {/* Message Content */}
      <div className={`max-w-[75%] ${isOwn ? 'items-end' : 'items-start'} flex flex-col`}>
        {message.type === 'image' ? (
          <div className={`rounded-2xl overflow-hidden ${isOwn ? 'bg-[#1B5E20]' : 'bg-white'}`}>
            <img src={message.message} alt="" className="max-w-full" />
          </div>
        ) : (
          <div
            className={`px-4 py-2 rounded-2xl ${
              isOwn
                ? 'bg-[#1B5E20] text-white rounded-br-md'
                : 'bg-white text-gray-900 border border-gray-200 rounded-bl-md'
            }`}
          >
            <p className="text-sm whitespace-pre-wrap break-words">{message.message}</p>
          </div>
        )}
        <p className="text-xs text-gray-400 mt-1 px-1">
          {message.created_date ? new Date(message.created_date).toLocaleTimeString('he-IL', {
            hour: '2-digit',
            minute: '2-digit',
          }) : ''}
        </p>
      </div>

      {/* Own Avatar */}
      {isOwn && (
        <div className="w-8 h-8 rounded-full bg-[#1B5E20]/10 flex items-center justify-center overflow-hidden flex-shrink-0">
          {senderProfile?.profile_image ? (
            <img src={senderProfile.profile_image} alt="" className="w-full h-full object-cover" />
          ) : (
            <User className="w-4 h-4 text-[#1B5E20]" />
          )}
        </div>
      )}
    </motion.div>
  );
}
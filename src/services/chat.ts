import apiClient from './api';
import { 
  Chat, 
  ChatListItem, 
  CreateChatRequest, 
  SendMessageRequest, 
  UpdateChatTitleRequest,
  SuccessResponse,
  QAHistoryItem
} from './types';

// Create a new chat with initial message
export const createChat = async (data: CreateChatRequest): Promise<Chat> => {
  const response = await apiClient.post<Chat>('/api/chats/', data);
  return response.data;
};

// Get all user's chats (chat history)
export const getAllChats = async (): Promise<ChatListItem[]> => {
  const response = await apiClient.get<ChatListItem[]>('/api/chats/');
  return response.data;
};

// Get a specific chat with all messages
export const getChat = async (chatId: string): Promise<Chat> => {
  const response = await apiClient.get<Chat>(`/api/chats/${chatId}`);
  return response.data;
};

// Send a message to an existing chat
export const sendMessage = async (chatId: string, data: SendMessageRequest): Promise<Chat> => {
  const response = await apiClient.post<Chat>(`/api/chats/${chatId}/messages`, data);
  return response.data;
};

// Update chat title
export const updateChatTitle = async (chatId: string, data: UpdateChatTitleRequest): Promise<Chat> => {
  const response = await apiClient.patch<Chat>(`/api/chats/${chatId}`, data);
  return response.data;
};

// Delete a chat
export const deleteChat = async (chatId: string): Promise<SuccessResponse> => {
  const response = await apiClient.delete<SuccessResponse>(`/api/chats/${chatId}`);
  return response.data;
};

// Get Q&A history
export const getQAHistory = async (): Promise<QAHistoryItem[]> => {
  const response = await apiClient.get<QAHistoryItem[]>('/api/prompts/');
  return response.data;
};

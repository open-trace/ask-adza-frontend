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

export const createChat = async (data: CreateChatRequest): Promise<Chat> => {
  const response = await apiClient.post<Chat>('/chats', data);
  return response.data;
};

export const getAllChats = async (): Promise<ChatListItem[]> => {
  const response = await apiClient.get<ChatListItem[]>('/chats');
  return response.data;
};

export const getChat = async (chatId: string): Promise<Chat> => {
  const response = await apiClient.get<Chat>(`/chats/${chatId}`);
  return response.data;
};

export const sendMessage = async (chatId: string, data: SendMessageRequest): Promise<Chat> => {
  const response = await apiClient.post<Chat>(`/chats/${chatId}/messages`, data);
  return response.data;
};

export const updateChatTitle = async (chatId: string, data: UpdateChatTitleRequest): Promise<Chat> => {
  const response = await apiClient.patch<Chat>(`/chats/${chatId}`, data);
  return response.data;
};

export const deleteChat = async (chatId: string): Promise<SuccessResponse> => {
  const response = await apiClient.delete<SuccessResponse>(`/chats/${chatId}`);
  return response.data;
};

export const getQAHistory = async (): Promise<QAHistoryItem[]> => {
  const response = await apiClient.get<QAHistoryItem[]>('/prompts');
  return response.data;
};

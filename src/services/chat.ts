import apiClient, { CHAT_REQUEST_TIMEOUT_MS } from './api';
import { 
  Chat, 
  ChatListItem, 
  CreateChatRequest, 
  SendMessageRequest, 
  UpdateChatTitleRequest,
  SuccessResponse,
  QAHistoryItem,
  ShareChatResponse
} from './types';

const chatRequestConfig = { timeout: CHAT_REQUEST_TIMEOUT_MS };

const sanitizePayload = <T extends Record<string, unknown>>(payload: T): Partial<T> =>
  Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined && value !== null)
  ) as Partial<T>;

export const createChat = async (data: CreateChatRequest): Promise<Chat> => {
  const response = await apiClient.post<Chat>('/chats', sanitizePayload(data), chatRequestConfig);
  return response.data;
};

export const getAllChats = async (includeArchived = false): Promise<ChatListItem[]> => {
  const response = await apiClient.get<ChatListItem[]>('/chats', {
    params: { includeArchived },
  });
  return response.data;
};

export const getChat = async (chatId: string): Promise<Chat> => {
  const response = await apiClient.get<Chat>(`/chats/${chatId}`);
  return response.data;
};

export const sendMessage = async (chatId: string, data: SendMessageRequest): Promise<Chat> => {
  const response = await apiClient.post<Chat>(`/chats/${chatId}/messages`, sanitizePayload(data), chatRequestConfig);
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

export const archiveChat = async (chatId: string): Promise<SuccessResponse> => {
  const response = await apiClient.post<SuccessResponse>(`/chats/${chatId}/archive`);
  return response.data;
};

export const unarchiveChat = async (chatId: string): Promise<SuccessResponse> => {
  const response = await apiClient.post<SuccessResponse>(`/chats/${chatId}/unarchive`);
  return response.data;
};

export const shareChat = async (chatId: string): Promise<ShareChatResponse> => {
  const response = await apiClient.post<ShareChatResponse>(`/chats/${chatId}/share`);
  return response.data;
};

export const unshareChat = async (chatId: string): Promise<SuccessResponse> => {
  const response = await apiClient.post<SuccessResponse>(`/chats/${chatId}/unshare`);
  return response.data;
};

export const getSharedChat = async (shareToken: string): Promise<Chat> => {
  const response = await apiClient.get<Chat>(`/chats/share/${shareToken}`);
  return response.data;
};

export const getQAHistory = async (): Promise<QAHistoryItem[]> => {
  const response = await apiClient.get<QAHistoryItem[]>('/prompts');
  return response.data;
};

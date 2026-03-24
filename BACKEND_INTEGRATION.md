# Ask ADZA - Backend API Integration Guide

## 🎉 Integration Complete!

Your Ask ADZA application has been successfully integrated with the backend APIs. All mock functionality has been replaced with real API calls.

## 📋 What's Changed

### ✅ New Features

1. **Real Authentication**
   - Sign up with email, password, and name
   - Login with email and password
   - JWT token-based authentication
   - Automatic token management and injection
   - Token expiration handling with auto-logout

2. **Real Chat Persistence**
   - All conversations stored on backend
   - Chat history synced across devices
   - Messages persisted in database
   - AI responses from backend

3. **Enhanced Error Handling**
   - User-friendly error messages
   - Network error handling
   - Token expiration detection
   - API error recovery

4. **Loading States**
   - Button loading indicators
   - Chat loading spinner
   - Smooth user feedback

5. **Category Support**
   - Chats can be created with categories
   - Categories: Government, NGOs, Agribusinesses, Farmers

### 🗑️ Removed

- Old unused `chat-screen.tsx` component
- localStorage chat storage (now backend-managed)
- Mock AI responses (now from backend)
- Mock authentication

### 📁 New Files Created

```
/src/services/
├── api.ts              # Axios instance with interceptors
├── auth.ts             # Authentication API calls
├── chat.ts             # Chat API calls
├── constants.ts        # API configuration & constants
└── types.ts            # TypeScript types for API
```

## 🚀 Quick Start

### 1. Start Backend Server

Make sure your backend is running:

```bash
# Navigate to backend directory
cd path/to/backend

# Start server
npm start
# or
node server.js
```

Backend should be running at: `http://localhost:5000`

### 2. Start Frontend

```bash
# In this directory
npm install  # If not already done
npm run dev  # or your start command
```

### 3. Test the Flow

1. **Sign Up**: Create a new account
   - Email: `test@example.com`
   - Password: Must be 8+ chars with uppercase, lowercase, and number
   - Name: Your full name

2. **Start Chatting**: 
   - Click on category cards
   - Select a suggested question
   - Or type your own question

3. **View History**: 
   - All chats appear in sidebar
   - Click to switch between conversations
   - Delete unwanted chats

4. **Logout**: 
   - Click "Sign out" in sidebar
   - Token is cleared automatically

## 🔧 Configuration

### Backend URL

To change the backend URL, edit `/src/services/constants.ts`:

```typescript
export const API_BASE_URL = 'http://localhost:5000';
// For production:
// export const API_BASE_URL = 'https://api.askadza.com';
```

### Token Storage

Tokens are stored in localStorage with key: `ask-adza-token`

To change this, edit `/src/services/constants.ts`:

```typescript
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'ask-adza-token',
  THEME: 'ask-adza-theme',
} as const;
```

## 🔐 Authentication Flow

1. User signs up/logs in
2. Backend returns JWT token
3. Token stored in localStorage
4. Token automatically added to all API requests via interceptor
5. If token expires (401 error):
   - Token cleared from localStorage
   - User automatically logged out
   - Redirected to login screen

## 📡 API Endpoints Used

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/users/me` - Get current user profile

### Chat
- `GET /api/chats/` - Get all user chats
- `POST /api/chats/` - Create new chat with initial message
- `GET /api/chats/:id` - Get specific chat with messages
- `POST /api/chats/:id/messages` - Send message to existing chat
- `DELETE /api/chats/:id` - Delete chat

## 🎨 Theme Persistence

Theme (dark/light mode) is still stored in localStorage as it's a frontend-only preference:
- Key: `ask-adza-theme`
- Values: `'light'` or `'dark'`

## 🐛 Error Handling

### Network Errors
If backend is down, users see friendly error messages:
- "Failed to connect to server"
- "Network error, please try again"

### Authentication Errors
- "Invalid email or password"
- "User already exists with this email"
- "Token expired, please login again"

### Chat Errors
- "Failed to send message"
- "Chat not found"
- "Failed to load conversations"

## 🔄 Auto-Scroll

Messages automatically scroll to bottom when:
- New message is sent
- AI response is received
- Chat is switched

## 📱 Mobile Responsive

- Sidebar can be toggled
- Input area stays at bottom
- Touch-friendly button sizes
- Optimized for mobile screens

## 🧪 Testing Checklist

- [x] Sign up with new account
- [x] Login with existing account
- [x] Create new chat
- [x] Send messages in chat
- [x] View chat history
- [x] Switch between chats
- [x] Delete chat
- [x] Logout
- [x] Token expiration handling
- [x] Error message display
- [x] Loading states
- [x] Dark/Light theme toggle
- [x] Mobile responsiveness
- [x] Category selection

## 🚨 Known Limitations

1. **Password Reset**: "Forgot Password?" button is non-functional (not in backend API yet)
2. **Settings**: Settings button is non-functional (no settings API)
3. **Help**: Help button is non-functional (no help system yet)
4. **Remember Me**: Checkbox exists but doesn't affect token expiration (7 days)

## 🔮 Future Enhancements

1. **Profile Management**: Update name, email, password
2. **Chat Titles**: Edit chat titles
3. **Export Chats**: Download conversation history
4. **Search**: Search through chat history
5. **Typing Indicators**: Show when AI is typing
6. **Message Timestamps**: Display message times
7. **Markdown Support**: Render formatted AI responses
8. **File Attachments**: Upload images/documents
9. **Voice Input**: Speech-to-text
10. **Multi-language**: Support for multiple languages

## 📞 Support

For backend API issues, contact the backend developer.

For frontend issues, check:
1. Browser console for errors
2. Network tab for failed API calls
3. localStorage for token issues

## 🎯 Next Steps

1. **Deploy Backend**: Deploy to production server
2. **Update API URL**: Change `API_BASE_URL` to production URL
3. **Environment Variables**: Use `.env` for configuration
4. **Error Monitoring**: Add Sentry or similar
5. **Analytics**: Add Google Analytics or Mixpanel
6. **Performance**: Optimize bundle size
7. **Security**: Add Content Security Policy headers
8. **Testing**: Add unit and integration tests

---

**Last Updated**: February 26, 2026  
**Version**: 2.0.0 (Backend Integrated)

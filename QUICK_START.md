# 🚀 Quick Start Guide - Ask ADZA

## For Developers New to This Project

### Prerequisites
- Node.js 18+ installed
- npm or pnpm installed
- Backend server running

---

## ⚡ 1-Minute Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template (optional)
cp .env.template .env.local

# 3. Start development server
npm run dev

# 4. Open browser
# http://localhost:5173 (or URL shown in terminal)
```

**That's it! You should see the login screen.**

---

## 📁 Project Structure

```
ask-adza/
├── src/
│   ├── app/
│   │   ├── components/
│   │   │   ├── chat-screen-gemini.tsx   # Main chat interface
│   │   │   ├── login-screen.tsx         # Login/signup form
│   │   │   ├── theme-provider.tsx       # Dark/light mode
│   │   │   └── ui/                      # Reusable UI components
│   │   └── App.tsx                      # Root component
│   │
│   ├── services/
│   │   ├── api.ts          # Axios instance + interceptors
│   │   ├── auth.ts         # Authentication functions
│   │   ├── chat.ts         # Chat API functions
│   │   ├── types.ts        # TypeScript types
│   │   └── constants.ts    # API URL & constants
│   │
│   └── styles/
│       ├── fonts.css       # IBM Plex Sans font
│       └── theme.css       # Design tokens
│
├── INTEGRATION_SUMMARY.md   # What was done
├── BACKEND_INTEGRATION.md   # Detailed guide
├── TROUBLESHOOTING.md       # Common issues
└── package.json
```

---

## 🔑 Key Concepts

### 1. Authentication
```typescript
// Login
await login({ email, password });
// Token is automatically stored and injected in all requests

// Logout
await logout();
// Token is cleared
```

### 2. Chat API
```typescript
// Create new chat
const chat = await createChat({ 
  message: "Hello", 
  category: "Farmers" 
});

// Send message to existing chat
const updated = await sendMessage(chatId, { 
  message: "Follow-up question" 
});

// Get all chats
const chats = await getAllChats();

// Delete chat
await deleteChat(chatId);
```

### 3. Error Handling
```typescript
try {
  await someApiCall();
} catch (error) {
  const message = handleApiError(error);
  // Show user-friendly error message
}
```

---

## 🎨 Styling

- **Framework**: Tailwind CSS v4
- **Font**: IBM Plex Sans
- **Primary Color**: #166616 (green)
- **Theme**: Dark/Light mode supported

### Using Theme
```tsx
import { useTheme } from './theme-provider';

const { theme, toggleTheme } = useTheme();
// theme is 'dark' or 'light'
```

---

## 🔧 Configuration

### Change Backend URL
Edit `/src/services/constants.ts`:
```typescript
export const API_BASE_URL = 'http://localhost:5000';
```

Or use environment variable in `.env.local`:
```
VITE_API_BASE_URL=http://localhost:5000
```

### Add New API Endpoint
1. Add function in `/src/services/chat.ts` or `/src/services/auth.ts`
2. Add TypeScript types in `/src/services/types.ts`
3. Use in component with proper error handling

Example:
```typescript
// In chat.ts
export const updateChatTitle = async (
  chatId: string, 
  title: string
): Promise<Chat> => {
  const response = await apiClient.patch(`/api/chats/${chatId}`, { title });
  return response.data;
};

// In component
try {
  await updateChatTitle(chatId, newTitle);
} catch (error) {
  setError(handleApiError(error));
}
```

---

## 🐛 Debugging

### View API Requests
1. Open DevTools (F12)
2. Go to Network tab
3. Filter by "Fetch/XHR"
4. See all API calls in real-time

### View Auth Token
```javascript
// In browser console
localStorage.getItem('ask-adza-token')
```

### Test Backend Directly
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test1234"}'
```

---

## 📝 Common Tasks

### Add New Category
1. Edit `/src/services/constants.ts`:
```typescript
export const CHAT_CATEGORIES = {
  GOVERNMENT: 'Government',
  NGOS: 'NGOs',
  AGRIBUSINESSES: 'Agribusinesses',
  FARMERS: 'Farmers',
  NEW_CATEGORY: 'NewCategory', // Add here
} as const;
```

2. Add to suggestion prompts in `chat-screen-gemini.tsx`

### Change Theme Colors
Edit `/src/styles/theme.css`:
```css
:root {
  --color-primary: #166616; /* Change this */
}
```

### Add Loading State
```tsx
const [isLoading, setIsLoading] = useState(false);

const handleAction = async () => {
  setIsLoading(true);
  try {
    await someApiCall();
  } finally {
    setIsLoading(false);
  }
};

<Button disabled={isLoading}>
  {isLoading ? 'Loading...' : 'Submit'}
</Button>
```

---

## 🧪 Testing

### Manual Testing Flow
1. Sign up with new account
2. Verify email validation works
3. Login with created account
4. Create new chat
5. Send multiple messages
6. Switch between chats
7. Delete a chat
8. Toggle dark/light mode
9. Logout
10. Login again

### Check Token Persistence
1. Login
2. Refresh page
3. Should stay logged in
4. Check localStorage has token

### Check Auto-Logout
1. Login
2. In DevTools Application tab, delete token from localStorage
3. Send a message or switch chat
4. Should auto-logout

---

## 🚨 Before Committing Code

- [ ] Code compiles without errors (`npm run build`)
- [ ] No console errors in browser
- [ ] Tested login/signup flow
- [ ] Tested chat functionality
- [ ] Checked responsive design
- [ ] No hardcoded API URLs (use constants)
- [ ] Added proper TypeScript types
- [ ] Error handling in place

---

## 📚 Resources

- **API Documentation**: See `BACKEND_INTEGRATION.md`
- **Troubleshooting**: See `TROUBLESHOOTING.md`
- **Component Library**: Radix UI + shadcn/ui
- **Icons**: Lucide React

---

## 💡 Pro Tips

1. **Keep DevTools open** while developing
2. **Check Network tab** for API errors
3. **Use TypeScript** for type safety
4. **Add console.logs** for debugging (remove before committing)
5. **Test in incognito** to verify fresh user experience

---

## 🤝 Getting Help

### Frontend Issues
- Check browser console
- Check Network tab for failed requests
- See `TROUBLESHOOTING.md`

### Backend Issues
- Check backend console/logs
- Verify endpoints with curl/Postman
- Contact backend developer

---

## 🎯 Next Steps

1. Read `INTEGRATION_SUMMARY.md` for overview
2. Explore the codebase
3. Try making a small change
4. Test thoroughly
5. Build something awesome! 🚀

---

**Happy Coding!** 💚

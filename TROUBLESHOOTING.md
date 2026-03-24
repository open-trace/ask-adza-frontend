# Ask ADZA - Troubleshooting Guide

## 🔧 Common Issues & Solutions

### 1. "Network Error" or "Failed to connect"

**Problem**: Frontend can't reach backend

**Solutions**:
- ✅ Verify backend is running at `http://localhost:5000`
- ✅ Check backend console for errors
- ✅ Verify CORS is enabled on backend
- ✅ Check if firewall is blocking port 5000

**Quick Test**:
```bash
curl http://localhost:5000/api/auth/login
# Should return a response (even if error)
```

### 2. "Token expired" or Auto-Logout

**Problem**: User gets logged out unexpectedly

**Solutions**:
- ✅ JWT token expires after 7 days (backend setting)
- ✅ Clear browser localStorage and login again
- ✅ Check backend console for JWT errors

**Clear Storage**:
```javascript
// In browser console
localStorage.clear();
// Then refresh page
```

### 3. Chat Messages Not Sending

**Problem**: Message stays in loading state

**Solutions**:
- ✅ Check backend `/api/chats/` endpoint is working
- ✅ Verify token is valid (check Network tab in DevTools)
- ✅ Check backend logs for errors
- ✅ Try logging out and back in

### 4. Chat History Not Loading

**Problem**: Sidebar shows empty or loading spinner forever

**Solutions**:
- ✅ Check `/api/chats/` GET endpoint
- ✅ Verify user has chats in database
- ✅ Check browser console for errors
- ✅ Try creating a new chat

### 5. "User already exists" on Sign Up

**Problem**: Email already registered

**Solutions**:
- ✅ Use a different email address
- ✅ Try logging in instead
- ✅ Contact admin to reset account if needed

### 6. Theme Not Persisting

**Problem**: Dark/light mode resets on refresh

**Solutions**:
- ✅ Check if localStorage is enabled
- ✅ Check browser privacy settings
- ✅ Try incognito/private mode to test

### 7. Sidebar Won't Open/Close

**Problem**: Menu button doesn't work

**Solutions**:
- ✅ Hard refresh (Ctrl+Shift+R or Cmd+Shift+R)
- ✅ Clear browser cache
- ✅ Check browser console for JavaScript errors

### 8. API Returns 401 Unauthorized

**Problem**: All API calls fail with 401

**Solutions**:
- ✅ Token is missing or invalid
- ✅ Logout and login again
- ✅ Clear localStorage: `localStorage.removeItem('ask-adza-token')`
- ✅ Check backend JWT secret is correct

### 9. CORS Errors

**Problem**: Browser blocks API requests

**Solutions**:
- ✅ Backend must have CORS enabled
- ✅ Add frontend URL to backend CORS whitelist
- ✅ Example backend CORS setup:
```javascript
// Backend code
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173'],
  credentials: true
}));
```

### 10. Slow API Response

**Problem**: Chat takes too long to respond

**Solutions**:
- ✅ Check backend AI integration
- ✅ Monitor backend server resources
- ✅ Check network latency
- ✅ Consider adding request timeout

## 🐛 Debugging Tips

### View API Requests

1. Open Browser DevTools (F12)
2. Go to "Network" tab
3. Filter by "Fetch/XHR"
4. Send a message
5. Check request/response details

### View Console Errors

1. Open Browser DevTools (F12)
2. Go to "Console" tab
3. Look for red errors
4. Copy error message for troubleshooting

### View localStorage

1. Open Browser DevTools (F12)
2. Go to "Application" tab (Chrome) or "Storage" tab (Firefox)
3. Click "Local Storage"
4. Check `ask-adza-token` and `ask-adza-theme`

### Test Backend Directly

```bash
# Test login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test1234"}'

# Test get chats (replace TOKEN)
curl http://localhost:5000/api/chats/ \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## 🔍 Error Messages Explained

| Error Message | Meaning | Action |
|--------------|---------|--------|
| "Invalid email or password" | Login credentials wrong | Check email/password |
| "User already exists" | Email already registered | Try login or use different email |
| "Token has been invalidated" | Token expired or revoked | Login again |
| "Chat not found" | Chat ID doesn't exist | Refresh chat list |
| "Failed to send message" | Backend error | Check backend logs |
| "Network error" | Can't reach backend | Verify backend is running |

## 📞 Getting Help

### Frontend Issues
1. Check browser console
2. Check Network tab
3. Clear cache and localStorage
4. Try incognito mode

### Backend Issues
1. Check backend console/logs
2. Verify endpoints are working
3. Check database connection
4. Verify JWT secret

### Database Issues
1. Check database is running
2. Verify connection string
3. Check user permissions
4. Run database migrations

## 🔄 Reset Everything

If all else fails:

```javascript
// 1. Clear frontend storage
localStorage.clear();
sessionStorage.clear();

// 2. Hard refresh
// Press Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)

// 3. Restart backend server

// 4. Try signing up with new account
```

## 📊 Health Check

Quick checklist to verify everything is working:

- [ ] Backend server running on port 5000
- [ ] Can sign up with new email
- [ ] Can login with credentials
- [ ] Can see chat interface after login
- [ ] Can send a message
- [ ] Can see AI response
- [ ] Message appears in sidebar
- [ ] Can switch between chats
- [ ] Can delete chat
- [ ] Can logout
- [ ] Theme toggle works
- [ ] Sidebar toggle works

## 💡 Pro Tips

1. **Keep DevTools Open**: Monitor requests in real-time
2. **Use Postman**: Test backend APIs independently
3. **Check Backend Logs**: Most issues show in backend console
4. **Network Tab**: Shows exact API calls and responses
5. **Console Logs**: Added throughout code for debugging

## 🚀 Performance Tips

1. **Slow Loading**: Check backend database queries
2. **Memory Leaks**: Clear old chats periodically
3. **Large Payloads**: Backend should paginate chat history
4. **Slow Scrolling**: Too many messages? Implement virtualization

---

**Need More Help?**  
Check the main documentation in `BACKEND_INTEGRATION.md`

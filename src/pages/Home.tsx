import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  MessageCircle,
  X,
  Minimize2,
  Send,
  User,
  Clock,
  Search,
  ChevronRight,
  Loader2,
  AlertCircle
} from 'lucide-react'
import { callAIAgent } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'
import { cn } from '@/lib/utils'

// Agent Configuration
const AGENT_ID = "695f8cb4c57d451439d48bbd"

// TypeScript Interfaces from response schema
interface AgentResult {
  response: string
  action_taken?: string
  data?: Record<string, any>
  suggestions?: string[]
}

interface AgentResponse {
  status: "success" | "error"
  result: AgentResult
  metadata?: {
    agent_name: string
    timestamp: string
  }
}

interface Message {
  id: string
  text: string
  sender: 'user' | 'agent'
  timestamp: Date
  suggestions?: string[]
}

interface Conversation {
  id: string
  customerId: string
  messages: Message[]
  status: 'active' | 'resolved'
  lastMessageTime: Date
  lastMessagePreview: string
}

// Sample conversations for admin dashboard
const SAMPLE_CONVERSATIONS: Conversation[] = [
  {
    id: '1',
    customerId: 'customer-001',
    status: 'active',
    lastMessageTime: new Date(Date.now() - 2 * 60 * 1000),
    lastMessagePreview: 'What are your pricing plans?',
    messages: [
      {
        id: 'm1',
        text: 'What are your pricing plans?',
        sender: 'user',
        timestamp: new Date(Date.now() - 3 * 60 * 1000)
      },
      {
        id: 'm2',
        text: 'We offer three pricing tiers: Starter at $29/month, Professional at $99/month, and Enterprise with custom pricing. Each plan includes different features and usage limits.',
        sender: 'agent',
        timestamp: new Date(Date.now() - 2 * 60 * 1000),
        suggestions: ['View detailed pricing', 'Start free trial', 'Compare plans']
      }
    ]
  },
  {
    id: '2',
    customerId: 'customer-002',
    status: 'active',
    lastMessageTime: new Date(Date.now() - 15 * 60 * 1000),
    lastMessagePreview: 'How do I reset my password?',
    messages: [
      {
        id: 'm3',
        text: 'How do I reset my password?',
        sender: 'user',
        timestamp: new Date(Date.now() - 20 * 60 * 1000)
      },
      {
        id: 'm4',
        text: 'To reset your password, click on "Forgot Password" on the login page, enter your email, and follow the instructions sent to your inbox.',
        sender: 'agent',
        timestamp: new Date(Date.now() - 15 * 60 * 1000)
      }
    ]
  },
  {
    id: '3',
    customerId: 'customer-003',
    status: 'resolved',
    lastMessageTime: new Date(Date.now() - 2 * 60 * 60 * 1000),
    lastMessagePreview: 'Do you offer refunds?',
    messages: [
      {
        id: 'm5',
        text: 'Do you offer refunds?',
        sender: 'user',
        timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000)
      },
      {
        id: 'm6',
        text: 'Yes, we offer a 30-day money-back guarantee on all our plans. If you are not satisfied, contact our support team for a full refund.',
        sender: 'agent',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000)
      }
    ]
  },
  {
    id: '4',
    customerId: 'customer-004',
    status: 'active',
    lastMessageTime: new Date(Date.now() - 24 * 60 * 60 * 1000),
    lastMessagePreview: 'Can I upgrade my plan mid-month?',
    messages: [
      {
        id: 'm7',
        text: 'Can I upgrade my plan mid-month?',
        sender: 'user',
        timestamp: new Date(Date.now() - 25 * 60 * 60 * 1000)
      },
      {
        id: 'm8',
        text: 'Absolutely! You can upgrade your plan anytime. The price difference will be prorated for the remaining days of your billing cycle.',
        sender: 'agent',
        timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000)
      }
    ]
  },
  {
    id: '5',
    customerId: 'customer-005',
    status: 'active',
    lastMessageTime: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    lastMessagePreview: 'Is there a mobile app available?',
    messages: [
      {
        id: 'm9',
        text: 'Is there a mobile app available?',
        sender: 'user',
        timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000 - 10 * 60 * 1000)
      },
      {
        id: 'm10',
        text: 'Yes! We have mobile apps for both iOS and Android. You can download them from the App Store or Google Play Store.',
        sender: 'agent',
        timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        suggestions: ['Download iOS app', 'Download Android app']
      }
    ]
  },
  {
    id: '6',
    customerId: 'customer-006',
    status: 'resolved',
    lastMessageTime: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    lastMessagePreview: 'What integrations do you support?',
    messages: [
      {
        id: 'm11',
        text: 'What integrations do you support?',
        sender: 'user',
        timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000 - 30 * 60 * 1000)
      },
      {
        id: 'm12',
        text: 'We support over 100 integrations including Slack, Salesforce, HubSpot, Zapier, and more. You can view the full list in our integrations directory.',
        sender: 'agent',
        timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
      }
    ]
  }
]

// Quick reply suggestions
const QUICK_REPLIES = [
  "What are your pricing plans?",
  "How do I reset my password?",
  "Do you offer refunds?"
]

// Format timestamp to relative time
function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`
  return `${days} day${days > 1 ? 's' : ''} ago`
}

// Format timestamp for message hover
function formatMessageTime(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

// Chat Widget Component (Collapsed)
function ChatWidget({ onClick }: { onClick: () => void }) {
  const [showTooltip, setShowTooltip] = useState(false)

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <div
        className="relative"
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        <Button
          onClick={onClick}
          size="lg"
          className="h-14 w-14 rounded-full bg-blue-600 hover:bg-blue-700 shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-110"
        >
          <MessageCircle className="h-6 w-6" />
        </Button>
        {showTooltip && (
          <div className="absolute bottom-full right-0 mb-2 px-3 py-1.5 bg-gray-900 text-white text-sm rounded-lg whitespace-nowrap shadow-lg">
            Chat with us
            <div className="absolute top-full right-4 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900" />
          </div>
        )}
      </div>
    </div>
  )
}

// Typing Indicator Component
function TypingIndicator() {
  return (
    <div className="flex items-start gap-2 mb-4">
      <Avatar className="h-8 w-8">
        <AvatarFallback className="bg-blue-100 text-blue-600">AI</AvatarFallback>
      </Avatar>
      <div className="flex items-center gap-1 bg-gray-100 rounded-2xl px-4 py-3">
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
    </div>
  )
}

// Message Bubble Component
function MessageBubble({ message }: { message: Message }) {
  const [showTime, setShowTime] = useState(false)
  const isUser = message.sender === 'user'

  return (
    <div
      className={cn("flex items-start gap-2 mb-4", isUser && "flex-row-reverse")}
      onMouseEnter={() => setShowTime(true)}
      onMouseLeave={() => setShowTime(false)}
    >
      <Avatar className="h-8 w-8">
        <AvatarFallback className={isUser ? "bg-blue-600 text-white" : "bg-blue-100 text-blue-600"}>
          {isUser ? <User className="h-4 w-4" /> : 'AI'}
        </AvatarFallback>
      </Avatar>
      <div className={cn("flex flex-col gap-1", isUser ? "items-end" : "items-start")}>
        <div
          className={cn(
            "rounded-2xl px-4 py-2 max-w-[280px] break-words",
            isUser
              ? "bg-blue-600 text-white"
              : "bg-gray-100 text-gray-900"
          )}
        >
          <p className="text-sm">{message.text}</p>
        </div>
        {showTime && (
          <span className="text-xs text-gray-400 px-2">
            {formatMessageTime(message.timestamp)}
          </span>
        )}
        {message.suggestions && message.suggestions.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2 max-w-[280px]">
            {message.suggestions.map((suggestion, idx) => (
              <Button
                key={idx}
                variant="outline"
                size="sm"
                className="text-xs h-7 rounded-full"
              >
                {suggestion}
              </Button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// Chat Window Component
function ChatWindow({ onClose, onMinimize }: { onClose: () => void; onMinimize: () => void }) {
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [sessionId] = useState(() => `session-${Date.now()}`)

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, isTyping])

  // Load conversation from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('chat-messages')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        setMessages(parsed.map((m: any) => ({
          ...m,
          timestamp: new Date(m.timestamp)
        })))
      } catch (e) {
        console.error('Failed to load messages:', e)
      }
    }
  }, [])

  // Save conversation to localStorage
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem('chat-messages', JSON.stringify(messages))
    }
  }, [messages])

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isTyping) return

    const userMessage: Message = {
      id: `msg-${Date.now()}`,
      text: text.trim(),
      sender: 'user',
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    setIsTyping(true)
    setError(null)

    try {
      const result = await callAIAgent(text.trim(), AGENT_ID, {
        session_id: sessionId
      })

      if (result.success && result.response) {
        const agentResponse = result.response as AgentResponse

        if (agentResponse.status === 'error') {
          setError(agentResponse.result.response || 'An error occurred')
          setIsTyping(false)
          return
        }

        const agentMessage: Message = {
          id: `msg-${Date.now()}-agent`,
          text: agentResponse.result.response,
          sender: 'agent',
          timestamp: new Date(),
          suggestions: agentResponse.result.suggestions
        }

        setMessages(prev => [...prev, agentMessage])
      } else {
        setError(result.error || 'Failed to get response')
      }
    } catch (e) {
      setError('Network error. Please try again.')
    } finally {
      setIsTyping(false)
    }
  }

  const handleQuickReply = (text: string) => {
    handleSendMessage(text)
  }

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage(inputValue)
    }
  }

  const charCount = inputValue.length
  const maxChars = 500

  return (
    <div className="fixed bottom-6 right-6 z-50 w-[400px] h-[500px] bg-white rounded-lg shadow-2xl flex flex-col overflow-hidden">
      {/* Header */}
      <div className="bg-blue-600 text-white px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-white rounded-full flex items-center justify-center">
            <MessageCircle className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <h3 className="font-semibold text-sm">Customer Support</h3>
            <div className="flex items-center gap-1">
              <div className="h-2 w-2 bg-green-400 rounded-full" />
              <span className="text-xs text-blue-100">Online</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={onMinimize}
            className="h-8 w-8 p-0 text-white hover:bg-blue-700"
          >
            <Minimize2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0 text-white hover:bg-blue-700"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Messages Area */}
      <div
        ref={scrollRef}
        className="flex-1 p-4 overflow-y-auto bg-white"
      >
        {/* Welcome Message */}
        {messages.length === 0 && (
          <div className="mb-6">
            <div className="flex items-start gap-2 mb-4">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-blue-100 text-blue-600">AI</AvatarFallback>
              </Avatar>
              <div className="bg-gray-100 rounded-2xl px-4 py-3 max-w-[280px]">
                <p className="text-sm text-gray-900">
                  Hi there! How can I help you today?
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-2 ml-10">
              <p className="text-xs text-gray-500 mb-1">Quick questions:</p>
              {QUICK_REPLIES.map((reply, idx) => (
                <Button
                  key={idx}
                  variant="outline"
                  size="sm"
                  onClick={() => handleQuickReply(reply)}
                  className="justify-start text-left h-auto py-2 text-sm"
                >
                  {reply}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Conversation Messages */}
        {messages.map(message => (
          <MessageBubble key={message.id} message={message} />
        ))}

        {/* Typing Indicator */}
        {isTyping && <TypingIndicator />}

        {/* Error Display */}
        {error && (
          <div className="flex items-start gap-2 mb-4">
            <AlertCircle className="h-5 w-5 text-red-500 mt-0.5" />
            <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2 max-w-[280px]">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </div>
        )}
      </div>

      {/* Input Section */}
      <div className="border-t bg-white p-4">
        <div className="flex items-end gap-2">
          <div className="flex-1 relative">
            <Input
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value.slice(0, maxChars))}
              onKeyPress={handleKeyPress}
              placeholder="Type your message..."
              className="pr-12"
              disabled={isTyping}
            />
            <span className={cn(
              "absolute right-3 top-1/2 -translate-y-1/2 text-xs",
              charCount > maxChars * 0.9 ? "text-red-500" : "text-gray-400"
            )}>
              {charCount}/{maxChars}
            </span>
          </div>
          <Button
            onClick={() => handleSendMessage(inputValue)}
            disabled={!inputValue.trim() || isTyping}
            size="sm"
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isTyping ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}

// Admin Dashboard Component
function AdminDashboard() {
  const [conversations, setConversations] = useState<Conversation[]>(SAMPLE_CONVERSATIONS)
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  // Filter conversations by search
  const filteredConversations = conversations.filter(conv =>
    conv.customerId.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.lastMessagePreview.toLowerCase().includes(searchQuery.toLowerCase())
  )

  // Calculate analytics
  const totalConversations = conversations.length
  const activeConversations = conversations.filter(c => c.status === 'active').length
  const resolvedConversations = conversations.filter(c => c.status === 'resolved').length
  const avgResponseTime = '2.5 min'

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">Manage customer support conversations</p>
        </div>
      </div>

      {/* Analytics Summary */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="grid grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Total Conversations</CardDescription>
              <CardTitle className="text-3xl">{totalConversations}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Active</CardDescription>
              <CardTitle className="text-3xl text-blue-600">{activeConversations}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Resolved</CardDescription>
              <CardTitle className="text-3xl text-green-600">{resolvedConversations}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Avg Response Time</CardDescription>
              <CardTitle className="text-3xl">{avgResponseTime}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-3 gap-6">
          {/* Conversation List */}
          <div className="col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Conversations</CardTitle>
                <div className="relative mt-3">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search conversations..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </CardHeader>
              <Separator />
              <ScrollArea className="h-[500px]">
                <div className="p-4 space-y-2">
                  {filteredConversations.map(conv => (
                    <Card
                      key={conv.id}
                      className={cn(
                        "cursor-pointer transition-colors hover:bg-gray-50",
                        selectedConversation?.id === conv.id && "border-blue-500 bg-blue-50"
                      )}
                      onClick={() => setSelectedConversation(conv)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="bg-gray-200 text-gray-600">
                                <User className="h-4 w-4" />
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium text-sm">{conv.customerId}</p>
                            </div>
                          </div>
                          <Badge variant={conv.status === 'active' ? 'default' : 'secondary'} className="text-xs">
                            {conv.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                          {conv.lastMessagePreview}
                        </p>
                        <div className="flex items-center gap-1 text-xs text-gray-400">
                          <Clock className="h-3 w-3" />
                          {formatRelativeTime(conv.lastMessageTime)}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            </Card>
          </div>

          {/* Conversation Detail */}
          <div className="col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  {selectedConversation ? 'Conversation Detail' : 'Select a conversation'}
                </CardTitle>
                {selectedConversation && (
                  <CardDescription>
                    {selectedConversation.customerId} - {selectedConversation.messages.length} messages
                  </CardDescription>
                )}
              </CardHeader>
              <Separator />
              <CardContent className="p-0">
                {selectedConversation ? (
                  <ScrollArea className="h-[500px] p-6">
                    <div className="space-y-4">
                      {selectedConversation.messages.map(message => (
                        <div
                          key={message.id}
                          className={cn(
                            "flex gap-3",
                            message.sender === 'user' ? "flex-row-reverse" : ""
                          )}
                        >
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className={
                              message.sender === 'user'
                                ? "bg-blue-600 text-white"
                                : "bg-blue-100 text-blue-600"
                            }>
                              {message.sender === 'user' ? <User className="h-4 w-4" /> : 'AI'}
                            </AvatarFallback>
                          </Avatar>
                          <div className={cn(
                            "flex flex-col gap-1",
                            message.sender === 'user' ? "items-end" : "items-start"
                          )}>
                            <div className={cn(
                              "rounded-lg px-4 py-2 max-w-md",
                              message.sender === 'user'
                                ? "bg-blue-600 text-white"
                                : "bg-gray-100 text-gray-900"
                            )}>
                              <p className="text-sm">{message.text}</p>
                            </div>
                            <span className="text-xs text-gray-400 px-2">
                              {formatMessageTime(message.timestamp)}
                            </span>
                            {message.suggestions && message.suggestions.length > 0 && (
                              <div className="flex flex-wrap gap-2 mt-1">
                                {message.suggestions.map((suggestion, idx) => (
                                  <Badge key={idx} variant="outline" className="text-xs">
                                    {suggestion}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                ) : (
                  <div className="h-[500px] flex items-center justify-center text-gray-400">
                    <div className="text-center">
                      <MessageCircle className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p className="text-sm">Select a conversation to view details</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

// Main Home Component
export default function Home() {
  const [view, setView] = useState<'widget' | 'chat' | 'admin'>('widget')

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Navigation Tabs */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-6 py-3">
          <Tabs value={view} onValueChange={(v) => setView(v as any)}>
            <TabsList>
              <TabsTrigger value="widget">Customer View</TabsTrigger>
              <TabsTrigger value="admin">Admin Dashboard</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {/* Content */}
      {view === 'admin' ? (
        <AdminDashboard />
      ) : (
        <div className="min-h-[calc(100vh-73px)] flex items-center justify-center p-6">
          <div className="text-center max-w-2xl">
            <MessageCircle className="h-16 w-16 mx-auto mb-6 text-blue-600" />
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              Customer Support Chat
            </h1>
            <p className="text-lg text-gray-600 mb-8">
              Click the chat button in the bottom-right corner to start a conversation with our AI-powered support agent.
            </p>
            <div className="bg-white rounded-lg shadow-md p-6 text-left">
              <h3 className="font-semibold text-gray-900 mb-3">Features:</h3>
              <ul className="space-y-2 text-gray-600">
                <li className="flex items-start gap-2">
                  <ChevronRight className="h-5 w-5 text-blue-600 mt-0.5" />
                  <span>Real-time AI-powered responses</span>
                </li>
                <li className="flex items-start gap-2">
                  <ChevronRight className="h-5 w-5 text-blue-600 mt-0.5" />
                  <span>Quick reply suggestions for common questions</span>
                </li>
                <li className="flex items-start gap-2">
                  <ChevronRight className="h-5 w-5 text-blue-600 mt-0.5" />
                  <span>Conversation history saved in your browser</span>
                </li>
                <li className="flex items-start gap-2">
                  <ChevronRight className="h-5 w-5 text-blue-600 mt-0.5" />
                  <span>Typing indicators and message timestamps</span>
                </li>
                <li className="flex items-start gap-2">
                  <ChevronRight className="h-5 w-5 text-blue-600 mt-0.5" />
                  <span>500 character limit per message</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Chat Widget / Window */}
      {view !== 'admin' && (
        <>
          {view === 'widget' ? (
            <ChatWidget onClick={() => setView('chat')} />
          ) : (
            <ChatWindow
              onClose={() => setView('widget')}
              onMinimize={() => setView('widget')}
            />
          )}
        </>
      )}
    </div>
  )
}

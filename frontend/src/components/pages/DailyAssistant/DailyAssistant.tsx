import { useLanguage, type Language } from '../../../context/LanguageContext'
import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent, KeyboardEvent, RefObject } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import { riseItem } from '../../../motion/presets'
import {
  FiCpu,
  FiFileText,
  FiMic,
  FiMicOff,
  FiPaperclip,
  FiSend,
  FiUser,
  FiX,
} from 'react-icons/fi'

interface Attachment {
  id: string
  name: string
  size: number
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  attachments: Attachment[]
  timestamp: number
}

function createId(): string {
  return Math.random().toString(36).slice(2, 10)
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatTime(timestamp: number, language: Language): string {
  return new Date(timestamp).toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' })
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content: "I'm Daiky. How can I help?",
  attachments: [],
  timestamp: Date.now(),
}

const SUGGESTIONS = [
  'What can you help me with?',
  'Summarize this document for me',
  'Draft a project status update',
]

function questionForDaiky(message: ChatMessage): string {
  const names = message.attachments.map((attachment) => attachment.name)
  if (names.length === 0) return message.content
  const note = `Attached file names only, contents were not uploaded: ${names.join(', ')}.`
  return message.content ? `${message.content}\n\n${note}` : note
}

async function requestDaikyReply(message: ChatMessage): Promise<string> {
  const response = await fetch('/api/daiky', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: questionForDaiky(message) }),
  })

  const raw = await response.text()
  let payload: { text?: string; error?: string } = {}
  try {
    payload = raw ? (JSON.parse(raw) as { text?: string; error?: string }) : {}
  } catch {
    throw new Error(`The chatbot server returned an unexpected response (HTTP ${response.status}).`)
  }
  if (!response.ok || !payload.text) {
    throw new Error(payload.error || 'Daiky could not reach the chat service.')
  }
  return payload.text
}

function useSpeechRecognition(onResult: (text: string) => void, language: Language) {
  const [isListening, setIsListening] = useState(false)
  const recognitionRef = useRef<SpeechRecognition | null>(null)

  const isSupported =
    typeof window !== 'undefined' && Boolean(window.SpeechRecognition ?? window.webkitSpeechRecognition)

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop()
    }
  }, [])

  function toggleListening() {
    if (!isSupported) return

    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
      return
    }

    const RecognitionCtor = window.SpeechRecognition ?? window.webkitSpeechRecognition
    if (!RecognitionCtor) return

    const recognition = new RecognitionCtor()
    recognition.lang = language === 'fr' ? 'fr-FR' : 'en-US'
    recognition.interimResults = false
    recognition.continuous = false

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? '')
        .join(' ')
        .trim()
      if (transcript) onResult(transcript)
    }
    recognition.onend = () => setIsListening(false)
    recognition.onerror = () => setIsListening(false)

    recognitionRef.current = recognition
    recognition.start()
    setIsListening(true)
  }

  return { isSupported, isListening, toggleListening }
}

function StatusPill() {
  return (
    <div className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-widest text-[var(--fg-faint)] sm:text-[10px]">
      <motion.span
        animate={{ opacity: [1, 0.3, 1] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
      />
      Daiky
    </div>
  )
}

function Avatar({ role }: { role: ChatMessage['role'] }) {
  const Icon = role === 'assistant' ? FiCpu : FiUser
  return (
    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[var(--border)] bg-[var(--btn-bg)]">
      <Icon className="h-3.5 w-3.5 text-[var(--fg-dim)]" />
    </div>
  )
}

function AttachmentChip({
  attachment,
  onRemove,
}: {
  attachment: Attachment
  onRemove?: () => void
}) {
  const { t } = useLanguage()
  return (
    <span className="flex items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--btn-bg)] px-2 py-1 font-mono text-[11px] text-[var(--fg-dim)]">
      <FiFileText className="h-3 w-3 shrink-0 text-[var(--fg-faint)]" />
      <span className="max-w-[10rem] truncate">{attachment.name}</span>
      <span className="text-[var(--fg-faint)]">{formatFileSize(attachment.size)}</span>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`${t("Remove")} ${attachment.name}`}
          className="ml-0.5 text-[var(--fg-faint)] hover:text-[var(--fg-strong)]"
        >
          <FiX className="h-3 w-3" />
        </button>
      )}
    </span>
  )
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const { language, t } = useLanguage()
  const isUser = message.role === 'user'

  return (
    <div className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : ''}`}>
      <Avatar role={message.role} />
      <div className={`flex max-w-[80%] flex-col gap-1.5 ${isUser ? 'items-end' : 'items-start'}`}>
        {message.content && (
          <div
            className={`rounded-lg border px-3.5 py-2.5 text-sm leading-relaxed ${
              isUser
                ? 'border-[var(--border)] bg-[var(--btn-bg)] text-[var(--fg)]'
                : 'border-[var(--border)] bg-[var(--content-bg)] text-[var(--fg-subtle)]'
            }`}
          >
            {isUser ? (
              message.content
            ) : (
              <ReactMarkdown
                components={{
                  p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                  strong: ({ children }) => (
                    <strong className="font-semibold text-[var(--fg)]">{children}</strong>
                  ),
                  ul: ({ children }) => <ul className="my-2 list-disc pl-4">{children}</ul>,
                  ol: ({ children }) => <ol className="my-2 list-decimal pl-4">{children}</ol>,
                  a: ({ href, children }) => (
                    <a href={href} className="underline underline-offset-2">
                      {children}
                    </a>
                  ),
                }}
              >
                {message.id === 'welcome' ? t(message.content) : message.content}
              </ReactMarkdown>
            )}
          </div>
        )}
        {message.attachments.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {message.attachments.map((attachment) => (
              <AttachmentChip key={attachment.id} attachment={attachment} />
            ))}
          </div>
        )}
        <span className="font-mono text-[9px] uppercase tracking-widest text-[var(--fg-faint)]">
          {formatTime(message.timestamp, language)}
        </span>
      </div>
    </div>
  )
}

function TypingBubble() {
  return (
    <div className="flex items-start gap-2.5">
      <Avatar role="assistant" />
      <div className="flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--content-bg)] px-3.5 py-3">
        {[0, 1, 2].map((dot) => (
          <motion.span
            key={dot}
            animate={{ y: [0, -3, 0], opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 0.9, repeat: Infinity, delay: dot * 0.15, ease: 'easeInOut' }}
            className="h-1.5 w-1.5 rounded-full bg-[var(--fg-faint)]"
          />
        ))}
      </div>
    </div>
  )
}

interface ChatInputDockProps {
  embedded: boolean
  inputValue: string
  onInputChange: (value: string) => void
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void
  onSubmit: (event: FormEvent) => void
  attachments: Attachment[]
  onRemoveAttachment: (id: string) => void
  fileInputRef: RefObject<HTMLInputElement | null>
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void
  voiceSupported: boolean
  isListening: boolean
  isBusy: boolean
  onToggleListening: () => void
}

function ChatInputDock({
  embedded,
  inputValue,
  onInputChange,
  onKeyDown,
  onSubmit,
  attachments,
  onRemoveAttachment,
  fileInputRef,
  onFileChange,
  voiceSupported,
  isListening,
  isBusy,
  onToggleListening,
}: ChatInputDockProps) {
  const { t } = useLanguage()
  const dock = (
    <div className={embedded
      ? 'sticky bottom-0 z-10 mt-3'
      : 'pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-3 pb-3 sm:px-6 sm:pb-6 md:px-12'}>
      <div className="pointer-events-auto w-full max-w-5xl">
        <div className="overflow-hidden rounded-md border border-[var(--panel-border)] bg-[var(--panel-bg)] shadow-[0_10px_30px_var(--panel-shadow)] backdrop-blur">
          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-1.5 border-b border-[var(--border)] px-4 py-3 sm:px-5">
              {attachments.map((attachment) => (
                <AttachmentChip
                  key={attachment.id}
                  attachment={attachment}
                  onRemove={() => onRemoveAttachment(attachment.id)}
                />
              ))}
            </div>
          )}

          <form onSubmit={onSubmit} className="flex items-end gap-2 px-3 py-3 sm:px-4">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={onFileChange}
              className="hidden"
            />

            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => fileInputRef.current?.click()}
              aria-label={t("Attach file")}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[var(--border-strong)] bg-[var(--btn-bg)] text-[var(--fg-muted)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--fg-strong)]"
            >
              <FiPaperclip className="h-3.5 w-3.5" />
            </motion.button>

            <motion.button
              type="button"
              whileHover={voiceSupported ? { scale: 1.08 } : undefined}
              whileTap={voiceSupported ? { scale: 0.92 } : undefined}
              onClick={onToggleListening}
              disabled={!voiceSupported}
              aria-label={t(isListening ? 'Stop voice input' : 'Start voice input')}
              title={voiceSupported ? undefined : t('Voice input is not supported in this browser')}
              className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded border transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                isListening
                  ? 'border-[var(--accent)] text-[var(--accent)]'
                  : 'border-[var(--border-strong)] bg-[var(--btn-bg)] text-[var(--fg-muted)] hover:border-[var(--border-hover)] hover:text-[var(--fg-strong)]'
              }`}
            >
              {isListening && (
                <motion.span
                  animate={{ scale: [1, 1.6], opacity: [0.5, 0] }}
                  transition={{ duration: 1.2, repeat: Infinity, ease: 'easeOut' }}
                  className="absolute inset-0 rounded border border-[var(--accent)]"
                />
              )}
              {isListening ? <FiMic className="h-3.5 w-3.5" /> : <FiMicOff className="h-3.5 w-3.5" />}
            </motion.button>

            <textarea
              value={inputValue}
              onChange={(event) => onInputChange(event.target.value)}
              onKeyDown={onKeyDown}
              placeholder={t("Message Daiky…")}
              rows={1}
              className="max-h-24 flex-1 resize-none rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] outline-none placeholder:text-[var(--fg-faint)] focus:border-[var(--border-hover)]"
            />

            <motion.button
              type="submit"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              disabled={isBusy || (!inputValue.trim() && attachments.length === 0)}
              aria-label={t("Send message")}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[var(--border-strong)] bg-[var(--btn-bg)] text-[var(--fg-muted)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--fg-strong)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FiSend className="h-3.5 w-3.5" />
            </motion.button>
          </form>
        </div>
      </div>
    </div>
  )

  return embedded ? dock : createPortal(dock, document.body)
}

function DailyAssistant({ embedded = false }: { embedded?: boolean }) {
  const { language, t } = useLanguage()
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE])
  const [inputValue, setInputValue] = useState('')
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [isThinking, setIsThinking] = useState(false)

  const scrollAnchorRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { isSupported: voiceSupported, isListening, toggleListening } = useSpeechRecognition(
    (transcript) => {
      setInputValue((current) => (current ? `${current} ${transcript}` : transcript))
    },
    language,
  )

  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, isThinking])

  function sendMessage(content: string, messageAttachments: Attachment[]) {
    const trimmed = content.trim()
    if (isThinking || (!trimmed && messageAttachments.length === 0)) return

    const userMessage: ChatMessage = {
      id: createId(),
      role: 'user',
      content: trimmed,
      attachments: messageAttachments,
      timestamp: Date.now(),
    }

    const history = [...messages, userMessage]
    setMessages(history)
    setInputValue('')
    setAttachments([])
    setIsThinking(true)

    void requestDaikyReply(userMessage)
      .then((content) => {
        setMessages((current) => [
          ...current,
          { id: createId(), role: 'assistant', content, attachments: [], timestamp: Date.now() },
        ])
      })
      .catch((error: unknown) => {
        const content = t(error instanceof Error ? error.message : 'Daiky could not reach the chat service.')
        setMessages((current) => [
          ...current,
          { id: createId(), role: 'assistant', content, attachments: [], timestamp: Date.now() },
        ])
      })
      .finally(() => setIsThinking(false))
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    sendMessage(inputValue, attachments)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      sendMessage(inputValue, attachments)
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    const staged = files.map((file) => ({ id: createId(), name: file.name, size: file.size }))
    setAttachments((current) => [...current, ...staged])
    event.target.value = ''
  }

  function removeAttachment(id: string) {
    setAttachments((current) => current.filter((attachment) => attachment.id !== id))
  }

  const showSuggestions = messages.length === 1

  return (
    <div className={embedded ? undefined : "pb-24 sm:pb-28"}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-6">
        <div>
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--fg-faint)]">
            {t("// Daily Assistant")}
          </p>
          <h1 className="font-mono text-xl font-bold uppercase tracking-widest text-[var(--fg-strong)] sm:text-2xl md:text-3xl">
            Daiky
          </h1>
        </div>
        <StatusPill />
      </div>

      <section className="overflow-hidden rounded-md border border-[var(--border)] bg-[var(--content-bg)]">
        <header className="flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--panel-bg)] px-4 py-2.5 sm:px-5">
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--fg-strong)] sm:text-xs">
            <span className="text-[var(--fg-faint)]">//</span>
            {t("Chat Session")}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full border border-[var(--border-strong)]" />
            <span className="h-1.5 w-1.5 rounded-full border border-[var(--border-strong)]" />
            <span className="h-1.5 w-1.5 rounded-full border border-[var(--border-strong)]" />
          </div>
        </header>

        <div className="flex h-[50vh] min-h-[280px] flex-col gap-4 overflow-y-auto px-4 py-4 sm:h-[55vh] sm:px-5 sm:py-5">
          {messages.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))}

          {showSuggestions && (
            <motion.div
              className="flex flex-wrap gap-2 pl-9"
              initial="hidden"
              animate="show"
              variants={{ show: { transition: { staggerChildren: 0.05 } } }}
            >
              {SUGGESTIONS.map((suggestion) => (
                <motion.button
                  key={suggestion}
                  type="button"
                  variants={riseItem}
                  whileHover={{ y: -2 }}
                  onClick={() => setInputValue(t(suggestion))}
                  className="rounded border border-[var(--border)] px-2.5 py-1 font-mono text-xs text-[var(--fg-dim)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--fg-strong)]"
                >
                  {t(suggestion)}
                </motion.button>
              ))}
            </motion.div>
          )}

          <AnimatePresence>
            {isThinking && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
              >
                <TypingBubble />
              </motion.div>
            )}
          </AnimatePresence>
          <div ref={scrollAnchorRef} />
        </div>
      </section>

      <ChatInputDock
        embedded={embedded}
        inputValue={inputValue}
        onInputChange={setInputValue}
        onKeyDown={handleKeyDown}
        onSubmit={handleSubmit}
        attachments={attachments}
        onRemoveAttachment={removeAttachment}
        fileInputRef={fileInputRef}
        onFileChange={handleFileChange}
        voiceSupported={voiceSupported}
        isListening={isListening}
        isBusy={isThinking}
        onToggleListening={toggleListening}
      />
    </div>
  )
}

export default DailyAssistant

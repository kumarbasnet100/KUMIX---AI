import React, { useContext, useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import './Main.css'
import { assets } from '../../assets/assets'
import { Context } from '../../context/Context'
import { speak, stopSpeaking, unlockSpeech } from '../../config/speech'

const Main = ()=> {

  const {onSent, messages, pending, error, setInput, input, image, setImage, pendingImage} = useContext(Context)
  const fileRef = useRef(null)
  const inputRef = useRef(null)
  const [imageError, setImageError] = useState('')

  // shrink the picked image so it uploads quickly
  const handleImage = async (e) => {
    const file = e.target.files[0]
    e.target.value = '' // lets the same file be picked again
    if (!file) return
    try {
      const bitmap = await createImageBitmap(file)
      const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(bitmap.width * scale)
      canvas.height = Math.round(bitmap.height * scale)
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      setImage(canvas.toDataURL('image/jpeg', 0.85))
      setImageError('')
    } catch (err) {
      console.error(err)
      setImageError('Could not open that image. Try a JPG or PNG.')
    }
  }
  const showResult = messages.length > 0 || pending !== null || error !== ''
  const bottomRef = useRef(null)

  // voice input
  const [listening, setListening] = useState(false)
  const [micError, setMicError] = useState('')
  const recognitionRef = useRef(null)
  const onSentRef = useRef(onSent)

  // voice replies, only for prompts that were spoken
  const [speaking, setSpeaking] = useState(false)
  const micOpenRef = useRef(false)
  const sayReply = (reply) => {
    // stay quiet if the send failed or the mic is open again
    if (!reply || micOpenRef.current) return
    setSpeaking(speak(reply, () => setSpeaking(false)))
  }

  // keep the latest onSent, so voice prompts go to the chat that is open
  useEffect(() => {
    onSentRef.current = onSent
  })

  useEffect(() => () => {
    const recognition = recognitionRef.current
    recognitionRef.current = null
    recognition?.abort()
    stopSpeaking()
  }, [])

  const toggleVoice = () => {
    if (listening) {
      recognitionRef.current?.stop()
      return
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setMicError('Voice input is not supported in this browser')
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = 'en-US'
    recognition.interimResults = true
    recognition.continuous = true
    const typed = input.trim() ? input.trim() + ' ' : ''

    // close the mic after 3 seconds of silence
    let voiceText = ''
    let failed = false
    let silenceTimer
    const restartTimer = () => {
      clearTimeout(silenceTimer)
      silenceTimer = setTimeout(() => recognition.stop(), 3000)
    }
    recognition.onstart = restartTimer

    recognition.onresult = (e) => {
      restartTimer()
      const spoken = Array.from(e.results).map((r) => r[0].transcript).join('')
      voiceText = typed + spoken
      setInput(voiceText)
    }
    recognition.onerror = (e) => {
      if (e.error === 'aborted') return
      failed = true
      console.error('Voice input error:', e.error)
      const reasons = {
        'not-allowed': 'Microphone access is blocked. Allow it in your browser',
        'service-not-allowed': 'Speech service is off. In Safari, turn on Dictation',
        'audio-capture': 'No microphone found',
        'network': 'Speech service unreachable. Try Google Chrome',
        'no-speech': 'No speech heard. Check your mic input',
      }
      setMicError(reasons[e.error] || `Voice input failed (${e.error})`)
    }
    recognition.onend = () => {
      clearTimeout(silenceTimer)
      setListening(false)
      if (recognitionRef.current === recognition) micOpenRef.current = false
      // send automatically, unless it failed or was already sent by hand
      if (!failed && voiceText && recognitionRef.current === recognition) {
        onSentRef.current(voiceText).then(sayReply)
      }
    }

    setMicError('')
    stopSpeaking() // so the mic does not hear the last reply
    unlockSpeech()
    micOpenRef.current = true
    recognitionRef.current = recognition
    recognition.start()
    setListening(true)
  }

  const send = () => {
    const spoken = micOpenRef.current // sent by hand while still speaking
    micOpenRef.current = false
    const recognition = recognitionRef.current
    recognitionRef.current = null
    recognition?.abort()
    stopSpeaking()
    const reply = onSent()
    if (spoken) reply.then(sayReply)
  }

  // scroll to the bottom on a new question or answer
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length, pending])

  return (
    <div className='main'>
      <div className="nav">
        <p>KUMIX - AI</p>
        <img src={assets.user_icon_kumar} alt="" />
      </div>
      <div className="main-container">

        {!showResult
        ?
        <>
          <div className="greet">
            <p><span>Hello.</span></p>
            <p>How can I help you today?</p>
          </div>
          <div className="cards">
            <div className="card">
              <p>Suggest beautiful places to see on an upcoming road trip</p>
              <img src={assets.compass_icon} alt="" />
            </div>
            <div className="card">
              <p>Briefly summarize this concept: urban planning</p>
              <img src={assets.bulb_icon} alt="" />
            </div>
            <div className="card">
              <p>Brainstorm team bonding activities for our work retreat</p>
              <img src={assets.message_icon} alt="" />
            </div>
            <div className="card">
              <p>Improve the readability of the following code</p>
              <img src={assets.code_icon} alt="" />
            </div>
          </div>
        </>
        :
        <div className='result'>
          {messages.map((m, i) => (
            <div key={i}>
              <div className="result-title">
                <img src={assets.user_icon_kumar} alt="" />
                <p>{m.prompt}</p>
              </div>
              {m.image && <img className="attached" src={m.image} alt="Uploaded" />}
              <div className="result-data">
                <img src={assets.gemini_icon} alt="" />
                <div className="markdown">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.response}</ReactMarkdown>
                </div>
              </div>
            </div>
          ))}

          {pending !== null && (
            <div>
              <div className="result-title">
                <img src={assets.user_icon_kumar} alt="" />
                <p>{pending}</p>
              </div>
              {pendingImage && <img className="attached" src={pendingImage} alt="Uploaded" />}
              <div className="result-data">
                <img src={assets.gemini_icon} alt="" />
                <div className='loader'>
                  <p>Just a second....</p>
                  <hr />
                  <hr />
                  <hr />
                </div>
              </div>
            </div>
          )}

          {error && <p>{error}</p>}
          <div ref={bottomRef} />
        </div>
        }

        <div className="main-bottom">
          {image && (
            <div className="preview">
              <img src={image} alt="Selected" />
              <button type="button" onClick={()=>setImage(null)} aria-label="Remove image">×</button>
            </div>
          )}
          {imageError && <p>{imageError}</p>}
          {speaking && (
            <button type="button" className="stop-voice" onClick={stopSpeaking}>Stop voice</button>
          )}
          <div
            className="search-box"
            onClick={(e)=>{
              // focus the prompt from anywhere in the box, except the icons
              if (!e.target.closest('img, input')) inputRef.current.focus()
            }}
          >
            <input
              ref={inputRef}
              onChange={(e)=>setInput(e.target.value)}
              onKeyDown={(e)=>e.key === 'Enter' && send()}
              value={input}
              type="text"
              placeholder={listening ? 'Listening...' : micError || 'Enter a prompt here'}
            />
            <div>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImage} hidden />
              <img onClick={()=>fileRef.current.click()} src={assets.gallery_icon} alt="Upload image" title="Upload image" />
              <img onClick={toggleVoice} className={listening ? 'listening' : ''} src={assets.mic_icon} alt="Voice input" title={listening ? 'Stop listening' : 'Speak your prompt'} />
              {input || image ? <img onClick={send} src={assets.send_icon} alt="" /> : null}
            </div>
          </div>
          <p className="bottom-info">
            KUMIX - AI may display inaccurate info, including about people, so double-check its responses. Your privacy and KUMIX - AI Apps
          </p>
        </div>
      </div>
    </div>
  )
}

export default Main
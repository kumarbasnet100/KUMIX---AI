import React, { useContext, useEffect, useRef } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import './Main.css'
import { assets } from '../../assets/assets'
import { Context } from '../../context/Context'

const Main = ()=> {

  const {onSent, messages, pending, error, setInput, input} = useContext(Context)
  const showResult = messages.length > 0 || pending !== null || error !== ''
  const bottomRef = useRef(null)

  // scroll to the bottom on a new question or answer
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length, pending])

  return (
    <div className='main'>
      <div className="nav">
        <p>Gemini</p>
        <img src={assets.user_icon_kumar} alt="" />
      </div>
      <div className="main-container">

        {!showResult
        ?
        <>
          <div className="greet">
            <p><span>Hello, Kumar.</span></p>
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
          <div className="search-box">
            <input
              onChange={(e)=>setInput(e.target.value)}
              onKeyDown={(e)=>e.key === 'Enter' && onSent()}
              value={input}
              type="text"
              placeholder='Enter a prompt here'
            />
            <div>
              <img src={assets.gallery_icon} alt="" />
              <img src={assets.mic_icon} alt="" />
              {input ? <img onClick={()=>onSent()} src={assets.send_icon} alt="" /> : null}
            </div>
          </div>
          <p className="bottom-info">
            Gemini may display inaccurate info, including about people, so double-check its responses. Your privacy and Gemini Apps
          </p>
        </div>
      </div>
    </div>
  )
}

export default Main
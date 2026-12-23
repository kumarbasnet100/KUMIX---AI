import React, { useContext, useEffect, useState } from 'react'
import './Sidebar.css'
import { assets } from '../../assets/assets'
import { Context } from '../../context/Context'

const Sidebar = () => {

  const [extended, setExtended] = useState(false)
  const {chats, loadChat, newChat} = useContext(Context)

  // on phones the sidebar is a drawer opened by the hamburger button
  const [open, setOpen] = useState(false)
  const showText = extended || open
  const close = () => setOpen(false)

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
    <button type="button" className="hamburger" onClick={()=>setOpen(true)} aria-label="Open menu" aria-expanded={open}>
      <img src={assets.menu_icon} alt="" />
    </button>
    {open && <div className="backdrop" onClick={close} />}
    <div className={open ? 'sidebar open' : 'sidebar'}>
      <div className="top">
        <img onClick={()=>open ? close() : setExtended(prev=>!prev)} className='menu' src={assets.menu_icon} alt="" />
        <div onClick={()=>{newChat(); close()}} className="new-chat">
          <img src={assets.plus_icon} alt="" />
          {showText ? <p>New Chat</p> : null}
        </div>
        {chats.length > 0 && (
          <div className="recent">
            <p className='recent-title'>Recent</p>
            {chats.map((chat)=>(
              <div
                key={chat.id}
                onClick={()=>{loadChat(chat.id); close()}}
                className="recent-entry"
                title={chat.messages[0].prompt}
              >
                <img src={assets.message_icon} alt="" />
                {showText ? <p>{chat.messages[0].prompt.slice(0,18)}...</p> : null}
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="bottom">
        <div className="bottom-item recent-entry">
          <img src={assets.question_icon} alt="" />
          {showText ? <p>Help</p> : null}
        </div>
        <div className="bottom-item recent-entry">
          <img src={assets.history_icon} alt="" />
          {showText ? <p>Activity</p> : null}
        </div>
        <div className="bottom-item recent-entry">
          <img src={assets.setting_icon} alt="" />
          {showText ? <p>Settings</p> : null}
        </div>
      </div>
    </div>
    </>
  )
}

export default Sidebar
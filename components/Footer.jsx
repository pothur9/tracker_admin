export default function Footer() {
  return (
    <footer className="footer">
      <div className="topbar-brand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/Alogo.png" alt="Sri Adavithata Seva Trust" className="topbar-logo" />
        <div>
          <div className="topbar-name" style={{ fontSize: 14 }}>Sri Adavithata Seva Trust</div>
          <div className="topbar-sub">Driver Tracker Portal</div>
        </div>
      </div>
      <div className="small">© {new Date().getFullYear()} Sri Adavithata Seva Trust. All rights reserved.</div>
    </footer>
  )
}

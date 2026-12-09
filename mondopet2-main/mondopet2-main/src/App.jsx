import { useEffect, useMemo, useState } from 'react'
import { Search, ShoppingBag, Menu, X, Heart, PawPrint, ChevronRight, Plus, Minus, Trash2, ShieldCheck, Truck, Sparkles, Instagram, Facebook, MessageCircle, PackageCheck, UserRound, LogIn, LogOut } from 'lucide-react'
import { supabase, hasSupabaseConfig } from './lib/supabase'
import { demoProducts } from './data/demoProducts'
import AdminPanel from './components/AdminPanel'

const categories = ['Tất cả','Thức Ăn','Ăn Vặt','Combo sản phẩm','Sản phẩm bán chạy','Sản phẩm mới']
const money = n => new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND'}).format(n || 0)

export default function App(){
  const [products,setProducts] = useState(demoProducts)
  const [category,setCategory] = useState('Tất cả')
  const [query,setQuery] = useState('')
  const [cart,setCart] = useState(()=>JSON.parse(localStorage.getItem('mondo_cart')||'[]'))
  const [cartOpen,setCartOpen] = useState(false)
  const [mobileOpen,setMobileOpen] = useState(false)
  const [selected,setSelected] = useState(null)
  const [toast,setToast] = useState('')
  const [customerOpen,setCustomerOpen] = useState(false)
  const [phone,setPhone] = useState('')
  const [password,setPassword] = useState('')
  const [customer,setCustomer] = useState(null)
  const [checkoutOpen,setCheckoutOpen] = useState(false)
  const [checkout,setCheckout] = useState({name:'',phone:'',address:'',note:'',payment:'COD'})
  const [orderDone,setOrderDone] = useState(false)
  const [adminOpen,setAdminOpen] = useState(false)

  useEffect(()=>{ localStorage.setItem('mondo_cart',JSON.stringify(cart)) },[cart])
  useEffect(()=>{
    if(!supabase) return
    supabase.from('products').select('*, product_variants(*)').eq('is_active',true).order('sort_order').then(({data,error})=>{
      if(!error && data?.length) setProducts(data.map(p=>{const v=(p.product_variants||[]).find(x=>x.is_active) || (p.product_variants||[])[0] || {}; return {...p,price:v.price??p.price??0,oldPrice:v.compare_at_price??null,unit:v.name||'Gói',stock:v.stock??0,variantId:v.id,emoji:p.emoji||'🐾',species:p.species||['Chó','Mèo']}}))
    })
  },[])
  const visible = useMemo(()=>products.filter(p=>(category==='Tất cả'||p.category===category||(category==='Sản phẩm bán chạy'&&p.badge==='Bán chạy')||(category==='Sản phẩm mới'&&p.badge==='Mới')) && (p.name+' '+p.description).toLowerCase().includes(query.toLowerCase())),[products,category,query])
  const total = cart.reduce((s,x)=>s+x.price*x.qty,0)
  const count = cart.reduce((s,x)=>s+x.qty,0)
  const notify = t=>{setToast(t);setTimeout(()=>setToast(''),2600)}
  const add = p=>{setCart(old=>{const found=old.find(x=>x.id===p.id);return found?old.map(x=>x.id===p.id?{...x,qty:x.qty+1}:x):[...old,{...p,qty:1}]});notify('Đã thêm vào giỏ hàng')}
  const changeQty = (id,delta)=>setCart(old=>old.map(x=>x.id===id?{...x,qty:Math.max(1,x.qty+delta)}:x))
  const remove = id=>setCart(old=>old.filter(x=>x.id!==id))
  const signIn = async e=>{
    e.preventDefault()
    if(!phone.trim()||!password){notify('Vui lòng nhập số điện thoại và mật khẩu');return}
    if(supabase){notify('Đăng nhập cần bật cấu hình xác thực điện thoại trong Supabase.');return}
    setCustomer({phone});setCustomerOpen(false);notify('Đã mở phiên khách demo trên thiết bị này')
  }
  const placeOrder = async e=>{
    e.preventDefault()
    if(!checkout.name||!checkout.phone||!checkout.address){notify('Vui lòng điền đủ thông tin nhận hàng');return}
    if(!cart.length)return
    if(supabase){notify('Cần cài đặt bảng đơn hàng và RPC bảo mật trước khi nhận đơn thật.');return}
    setOrderDone(true);setCart([]);notify('Đơn demo đã được ghi nhận trên màn hình')
  }
  return <div className="app">
    <div className="topline">Giao hàng toàn quốc · Tư vấn nhanh qua Zalo <span>Hotline: 09xx xxx xxx</span></div>
    <header className="header">
      <button className="iconbtn mobile-toggle" onClick={()=>setMobileOpen(!mobileOpen)} aria-label="Menu">{mobileOpen?<X/>:<Menu/>}</button>
      <a className="brand" href="#"><div className="brand-mark">MONDO<span>🐾</span></div><small>PANI · PET CARE</small></a>
      <nav className={mobileOpen?'nav open':'nav'}>{categories.slice(1,5).map(c=><button key={c} onClick={()=>{setCategory(c);setMobileOpen(false)}}>{c}</button>)}</nav>
      <div className="header-actions">
        <div className="searchbox"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Tìm sản phẩm..."/></div>
        <button className="iconbtn" onClick={()=>setCustomerOpen(true)} title="Tài khoản"><UserRound/></button>
        <button className="iconbtn bagbtn" onClick={()=>setCartOpen(true)} title="Giỏ hàng"><ShoppingBag/><i>{count}</i></button>
      </div>
    </header>
    <main>
      <section className="hero">
        <div className="hero-copy"><span className="eyebrow"><PawPrint size={15}/> YÊU THƯƠNG TỪ NHỮNG ĐIỀU NHỎ</span><h1>Bữa ăn vui hơn,<br/><em>bé cưng khỏe hơn.</em></h1><p>Thức ăn và món thưởng được tuyển chọn cho những chiếc bụng nhỏ luôn háo hức mỗi ngày.</p><button className="primary" onClick={()=>document.getElementById('products').scrollIntoView({behavior:'smooth'})}>Khám phá sản phẩm <ChevronRight size={18}/></button><div className="hero-points"><span><ShieldCheck/> Chọn lọc kỹ</span><span><Truck/> Giao hàng toàn quốc</span></div></div>
        <div className="hero-art"><div className="sun"></div><div className="pet-card"><div className="pet-emoji">🐶</div><div className="pet-caption">Yummy time!</div></div><div className="floating f1">🐾</div><div className="floating f2">♡</div><div className="floating f3">🐱</div><div className="hero-sticker">Made with<br/><b>LOVE</b> ♡</div></div>
      </section>
      <section className="benefits"><div><span>✦</span><b>Nguyên liệu chọn lọc</b><small>Chú trọng chất lượng</small></div><div><span>♡</span><b>Dành cho chó & mèo</b><small>Nhiều lựa chọn phù hợp</small></div><div><span>☼</span><b>Đóng gói cẩn thận</b><small>Tiện bảo quản, sử dụng</small></div><div><span>➜</span><b>Hỗ trợ tận tâm</b><small>Đồng hành sau mua</small></div></section>
      <section className="products-section" id="products"><div className="section-head"><div><span className="eyebrow">MONDOPET SHOP</span><h2>Chọn món bé thích</h2><p>Những món ngon cho từng chiếc đuôi vui vẻ.</p></div><button className="textlink" onClick={()=>setCategory('Tất cả')}>Xem tất cả <ChevronRight size={16}/></button></div>
        <div className="chips">{categories.map(c=><button key={c} className={category===c?'active':''} onClick={()=>setCategory(c)}>{c}</button>)}</div>
        <div className="product-grid">{visible.map(p=><article className="product-card" key={p.id}><button className="heart" onClick={()=>notify('Tính năng yêu thích sẽ được bổ sung khi có tài khoản')}><Heart size={18}/></button><button className="product-visual" onClick={()=>setSelected(p)}><div className="product-emoji">{p.emoji||'🐾'}</div><span>{p.badge||'MONDOPET'}</span></button><div className="product-info"><small>{p.category}</small><h3 onClick={()=>setSelected(p)}>{p.name}</h3><p>{p.species?.join(' · ')||'Chó · Mèo'}</p><div className="price-row"><b>{money(p.price)}</b>{p.oldPrice&&<del>{money(p.oldPrice)}</del>}</div><button className="add-btn" onClick={()=>add(p)}><Plus size={17}/> Thêm vào giỏ</button></div></article>)}</div>
        {!visible.length&&<div className="empty">Không tìm thấy sản phẩm phù hợp.</div>}
      </section>
      <section className="story"><div className="story-art"><span>🐕</span><span>🐈</span><b>MONDOPET</b></div><div><span className="eyebrow">CHUYỆN NHÀ MONDO</span><h2>Chăm chút từng món nhỏ,<br/><em>trọn niềm vui của bé.</em></h2><p>MondoPet mong muốn giúp mỗi bữa ăn và giờ thưởng của thú cưng trở nên vui vẻ hơn. Chúng mình ưu tiên sự rõ ràng về sản phẩm, cách dùng và chăm sóc khách hàng.</p><button className="outline" onClick={()=>notify('Cảm ơn bạn đã quan tâm MondoPet!')}>Tìm hiểu về MondoPet</button></div></section>
      <section className="newsletter"><Sparkles/><div><h2>Luôn có điều dễ thương đang chờ</h2><p>Theo dõi MondoPet để cập nhật sản phẩm và ưu đãi mới.</p></div><button className="primary" onClick={()=>setCustomerOpen(true)}>Tham gia cùng Mondo</button></section>
    </main>
    <footer><div className="footer-brand"><div className="brand-mark">MONDO<span>🐾</span></div><small>PANI · PET CARE</small><p>Đồng hành cùng những người bạn bốn chân.</p></div><div><b>Hỗ trợ khách hàng</b><a href="#">Hướng dẫn đặt hàng</a><a href="#">Chính sách vận chuyển</a><a href="#">Đổi trả & khiếu nại</a></div><div><b>Liên hệ</b><button className="footer-admin" onClick={()=>setAdminOpen(true)}>Quản trị cửa hàng</button><a href="#">Zalo: cập nhật trong quản trị</a><a href="#">Facebook: cập nhật trong quản trị</a><a href="#">TikTok Shop: MondoPet-PANI</a></div><div className="social"><b>Kết nối với MondoPet</b><p><Facebook/><Instagram/><MessageCircle/></p></div><div className="copyright">© 2026 MondoPet. All rights reserved.</div></footer>
    {cartOpen&&<div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&setCartOpen(false)}><aside className="drawer"><div className="drawer-head"><h2>Giỏ hàng <small>({count} sản phẩm)</small></h2><button className="iconbtn" onClick={()=>setCartOpen(false)}><X/></button></div>{!cart.length?<div className="empty-cart"><ShoppingBag size={42}/><b>Giỏ hàng đang trống</b><p>Thêm món ngon cho bé nhé!</p><button className="primary" onClick={()=>setCartOpen(false)}>Tiếp tục mua sắm</button></div>:<><div className="cart-lines">{cart.map(x=><div className="cart-line" key={x.id}><div className="cart-thumb">{x.emoji}</div><div className="cart-line-info"><b>{x.name}</b><small>{money(x.price)} / {x.unit}</small><div className="qty"><button onClick={()=>changeQty(x.id,-1)}><Minus size={13}/></button><span>{x.qty}</span><button onClick={()=>changeQty(x.id,1)}><Plus size={13}/></button><button className="remove" onClick={()=>remove(x.id)}><Trash2 size={14}/></button></div></div><b>{money(x.price*x.qty)}</b></div>)}</div><div className="cart-bottom"><div><span>Tạm tính</span><b>{money(total)}</b></div><button className="primary full" onClick={()=>{setCartOpen(false);setCheckoutOpen(true)}}>Tiến hành đặt hàng</button><small>Phí vận chuyển sẽ được xác nhận theo địa chỉ.</small></div></>}</aside></div>}
    {selected&&<div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&setSelected(null)}><div className="modal product-modal"><button className="close" onClick={()=>setSelected(null)}><X/></button><div className="detail-art">{selected.emoji}</div><div><span className="eyebrow">{selected.category}</span><h2>{selected.name}</h2><p>{selected.description}</p><p className="species">{selected.species?.join(' · ')}</p><h3 className="detail-price">{money(selected.price)} <small>/{selected.unit}</small></h3><p className="stock">Còn hàng: {selected.stock??'Liên hệ'}</p><button className="primary full" onClick={()=>{add(selected);setSelected(null)}}><ShoppingBag size={18}/> Thêm vào giỏ</button></div></div></div>}
    {customerOpen&&<div className="overlay"><div className="modal small-modal"><button className="close" onClick={()=>setCustomerOpen(false)}><X/></button><div className="modal-icon"><UserRound/></div><h2>Tài khoản MondoPet</h2><p>Đăng nhập bằng số điện thoại để theo dõi đơn hàng và ưu đãi.</p><form onSubmit={signIn}><label>Số điện thoại</label><input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Nhập số điện thoại"/><label>Mật khẩu</label><input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Nhập mật khẩu"/><button className="primary full">Đăng nhập</button></form><small className="hint">Đăng ký và khôi phục mật khẩu sẽ được hoàn thiện cùng cấu hình xác thực.</small></div></div>}
    {checkoutOpen&&<div className="overlay"><div className="modal checkout-modal"><button className="close" onClick={()=>setCheckoutOpen(false)}><X/></button>{orderDone?<><div className="modal-icon success"><PackageCheck/></div><h2>Đã ghi nhận đơn demo</h2><p>Đây chưa phải đơn hàng thật. Cần hoàn thiện backend trước khi mở bán.</p><button className="primary full" onClick={()=>{setCheckoutOpen(false);setOrderDone(false)}}>Đóng</button></>:<><h2>Thông tin nhận hàng</h2><p>Vui lòng kiểm tra kỹ số điện thoại và địa chỉ.</p><form onSubmit={placeOrder}><label>Họ tên người nhận</label><input value={checkout.name} onChange={e=>setCheckout({...checkout,name:e.target.value})} required/><label>Số điện thoại</label><input value={checkout.phone} onChange={e=>setCheckout({...checkout,phone:e.target.value})} required/><label>Địa chỉ nhận hàng</label><textarea value={checkout.address} onChange={e=>setCheckout({...checkout,address:e.target.value})} required/><label>Ghi chú</label><textarea value={checkout.note} onChange={e=>setCheckout({...checkout,note:e.target.value})}/><label>Thanh toán</label><select value={checkout.payment} onChange={e=>setCheckout({...checkout,payment:e.target.value})}><option value="COD">Thanh toán khi nhận hàng (COD)</option><option value="BANK">Chuyển khoản ngân hàng (QR sẽ cấu hình sau)</option></select><div className="checkout-total"><span>Tạm tính</span><b>{money(total)}</b></div><button className="primary full">Xác nhận thông tin</button></form></>}</div></div>}
    {adminOpen&&<AdminPanel onClose={()=>setAdminOpen(false)} notify={notify}/>}
    {toast&&<div className="toast">{toast}</div>}
    <div className="dev-note">{hasSupabaseConfig?'Đã có cấu hình Supabase · Chế độ dữ liệu đang chờ khởi tạo':'Bản dựng giao diện · Chưa kết nối Supabase'}</div>
  </div>
}
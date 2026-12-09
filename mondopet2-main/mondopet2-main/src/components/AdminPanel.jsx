import { useEffect, useState } from 'react'
import { X, LogIn, LogOut, Package, Plus, RefreshCw, Save, Trash2, ShieldCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'

const empty = {name:'',slug:'',category:'Ăn Vặt',description:'',species:'Chó,Mèo',emoji:'🐾',variant:'50g',price:'',stock:'0',sku:''}
const money = n => new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND'}).format(n||0)

export default function AdminPanel({onClose,notify}){
  const [phone,setPhone]=useState('')
  const [password,setPassword]=useState('')
  const [session,setSession]=useState(null)
  const [allowed,setAllowed]=useState(false)
  const [busy,setBusy]=useState(false)
  const [products,setProducts]=useState([])
  const [form,setForm]=useState(empty)
  const [editing,setEditing]=useState(null)
  const [error,setError]=useState('')
  const [tab,setTab]=useState('products')

  const load=async()=>{
    if(!supabase)return
    setBusy(true)
    const {data,error}=await supabase.from('products').select('*,product_variants(*)').order('sort_order')
    if(error)setError(error.message); else setProducts(data||[])
    setBusy(false)
  }
  const verify=async user=>{
    if(!user||!supabase){setAllowed(false);return}
    const {data,error}=await supabase.from('admin_users').select('id,role,display_name').eq('id',user.id).maybeSingle()
    if(error){setError(error.message);setAllowed(false);return}
    setAllowed(Boolean(data))
    if(data){setSession({user,admin:data});load()}
    else setError('Tài khoản đã đăng nhập nhưng chưa được cấp quyền quản trị.')
  }
  useEffect(()=>{
    if(!supabase){setError('Chưa cấu hình Supabase trong biến môi trường.');return}
    supabase.auth.getSession().then(({data})=>verify(data.session?.user))
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>verify(s?.user))
    return ()=>subscription.unsubscribe()
  },[])
  const login=async e=>{
    e.preventDefault();setBusy(true);setError('')
    const {data,error}=await supabase.auth.signInWithPassword({phone,password})
    if(error)setError(error.message); else await verify(data.user)
    setBusy(false)
  }
  const logout=async()=>{await supabase.auth.signOut();setSession(null);setAllowed(false);setProducts([])}
  const save=async e=>{
    e.preventDefault();if(!supabase||!allowed)return
    setBusy(true);setError('')
    const slug=(form.slug||form.name).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'')
    const payload={name:form.name,slug,category:form.category,description:form.description,species:form.species.split(',').map(x=>x.trim()).filter(Boolean),emoji:form.emoji||'🐾',is_active:true}
    let productId=editing
    let result
    if(editing) result=await supabase.from('products').update(payload).eq('id',editing).select('id').single()
    else {result=await supabase.from('products').insert(payload).select('id').single();productId=result.data?.id}
    if(result.error){setError(result.error.message);setBusy(false);return}
    const variantPayload={product_id:productId,name:form.variant,sku:form.sku||null,price:Number(form.price),stock:Number(form.stock),is_active:true}
    const {data:existing}=await supabase.from('product_variants').select('id').eq('product_id',productId).limit(1)
    let variantResult
    if(existing?.length)variantResult=await supabase.from('product_variants').update(variantPayload).eq('id',existing[0].id)
    else variantResult=await supabase.from('product_variants').insert(variantPayload)
    if(variantResult.error)setError(variantResult.error.message)
    else {notify(editing?'Đã cập nhật sản phẩm':'Đã thêm sản phẩm');setForm(empty);setEditing(null);await load()}
    setBusy(false)
  }
  const edit=p=>{
    const v=p.product_variants?.[0]||{}
    setEditing(p.id);setForm({name:p.name,slug:p.slug,category:p.category,description:p.description||'',species:(p.species||[]).join(','),emoji:p.emoji||'🐾',variant:v.name||'50g',price:String(v.price??''),stock:String(v.stock??0),sku:v.sku||''})
  }
  const remove=async p=>{
    if(!confirm(`Ẩn sản phẩm "${p.name}" khỏi cửa hàng?`))return
    const {error}=await supabase.from('products').update({is_active:false}).eq('id',p.id)
    if(error)setError(error.message);else{notify('Đã ẩn sản phẩm');load()}
  }
  return <div className="overlay admin-overlay"><section className="admin-shell">
    <header className="admin-head"><div><span className="eyebrow"><ShieldCheck size={14}/> MONDOPET ADMIN</span><h2>Quản trị cửa hàng</h2></div><button className="iconbtn" onClick={onClose}><X/></button></header>
    {!allowed?<form className="admin-login" onSubmit={login}><div className="modal-icon"><LogIn/></div><h3>Đăng nhập quản trị</h3><p>Chỉ tài khoản đã được chủ shop cấp quyền mới truy cập được.</p><label>Số điện thoại</label><input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Số điện thoại đăng ký Auth" required/><label>Mật khẩu</label><input type="password" value={password} onChange={e=>setPassword(e.target.value)} required/><button className="primary full" disabled={busy}>{busy?'Đang kiểm tra...':'Đăng nhập'}</button>{error&&<p className="admin-error">{error}</p>}</form>:<><div className="admin-toolbar"><div><b>Xin chào, {session?.admin?.display_name||'Quản trị viên'}</b><small>Vai trò: {session?.admin?.role}</small></div><button className="outline" onClick={logout}><LogOut size={15}/> Đăng xuất</button></div><div className="admin-tabs"><button className={tab==='products'?'selected':''} onClick={()=>setTab('products')}><Package size={16}/> Sản phẩm</button><button onClick={()=>notify('Quản lý đơn hàng sẽ được triển khai ở phần tiếp theo.')}>Đơn hàng</button><button onClick={()=>notify('Báo cáo sẽ được triển khai sau khi hoàn thiện dữ liệu đơn hàng.')}>Báo cáo</button></div>{tab==='products'&&<div className="admin-content"><div className="admin-list"><div className="admin-list-head"><h3>Sản phẩm ({products.length})</h3><button className="outline" onClick={load}><RefreshCw size={14}/> Làm mới</button></div>{products.map(p=><div className="admin-product" key={p.id}><span>{p.emoji||'🐾'}</span><div><b>{p.name}</b><small>{p.category} · {(p.product_variants||[]).length} biến thể</small><small>{(p.product_variants||[]).map(v=>`${v.name}: ${money(v.price)} · tồn ${v.stock}`).join(' | ')}</small></div><button className="outline" onClick={()=>edit(p)}>Sửa</button><button className="iconbtn" onClick={()=>remove(p)} title="Ẩn"><Trash2 size={16}/></button></div>)}</div><form className="admin-form" onSubmit={save}><h3>{editing?'Sửa sản phẩm':'Thêm sản phẩm'}</h3><label>Tên sản phẩm</label><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/><label>Slug (để trống sẽ tự tạo)</label><input value={form.slug} onChange={e=>setForm({...form,slug:e.target.value})}/><label>Danh mục</label><select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}><option>Thức Ăn</option><option>Ăn Vặt</option><option>Combo sản phẩm</option></select><label>Mô tả</label><textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/><label>Đối tượng (ngăn cách bằng dấu phẩy)</label><input value={form.species} onChange={e=>setForm({...form,species:e.target.value})}/><div className="admin-two"><div><label>Biến thể / quy cách</label><input value={form.variant} onChange={e=>setForm({...form,variant:e.target.value})}/></div><div><label>Emoji tạm</label><input value={form.emoji} onChange={e=>setForm({...form,emoji:e.target.value})}/></div></div><div className="admin-two"><div><label>Giá (VNĐ)</label><input type="number" min="0" value={form.price} onChange={e=>setForm({...form,price:e.target.value})} required/></div><div><label>Tồn kho</label><input type="number" min="0" value={form.stock} onChange={e=>setForm({...form,stock:e.target.value})} required/></div></div><label>SKU</label><input value={form.sku} onChange={e=>setForm({...form,sku:e.target.value})}/><button className="primary full" disabled={busy}><Save size={16}/>{busy?'Đang lưu...':'Lưu sản phẩm'}</button>{editing&&<button type="button" className="outline full" onClick={()=>{setEditing(null);setForm(empty)}}>Hủy sửa</button>}{error&&<p className="admin-error">{error}</p>}</form></div>}</>}
    <p className="admin-footnote">Không cấp quyền quản trị bằng giao diện công khai. Chủ shop phải tạo tài khoản Auth và thêm quyền admin bằng thao tác bảo mật trong Supabase.</p>
  </section></div>
}
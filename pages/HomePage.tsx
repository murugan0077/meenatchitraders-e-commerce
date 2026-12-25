import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PRODUCT_SUGGESTIONS as categories } from '../constants';
import ProductCard from '../components/ProductCard';
import { Product } from '../types';
import { productService } from '../services/productService';

const Showcase = lazy(()=>import('../components/Showcase'));
const symbols = [
  'M15 4h10v6H15z M16 10v4q-5 2-5 6v15h18V20q0-4-5-6v-4 M11 22h18M11 30h18 M33 5v8m-4-4h8',
  'M9 5h22l-2 6 4 23H7l4-23z M11 11h18 M13 23q3-5 7 0t7 0 M14 28h12',
  'M9 9h22v5H9z M10 14l2 20h16l2-20 M14 9V6h12v3 M16 23h8m-4-4v8',
  'M13 6h14l4 3M20 6v6 M16 12h8v4H16z M16 16q-5 2-5 7v11h18V23q0-5-5-7 M11 24h18 M34 15q-5 7 0 7t0-7',
  'M20 4C17 12 8 19 8 25a12 12 0 0024 0C32 19 23 12 20 4 M13 25q0 6 6 7',
  'M11 5h11v6H11z M12 11l-5 9v14h26V19q0-8-12-8 M25 16q5 0 4 10h-4z M8 22h12 M8 29h12',
];

export default function HomePage(){
  const [products,setProducts]=useState<Product[]>([]);
  const [status,setStatus]=useState('loading');
  const [selection,setSelection]=useState<number|null>(null);
  useEffect(()=>{
    let active=true;
    productService.getProducts().then(items=>{
      if(active){setProducts(items);setStatus('ready')}
    }).catch(()=>{if(active)setStatus('error')});
    return ()=>{active=false};
  },[]);
  const shown=selection===null ? products : products.filter(p=>p.name.toLowerCase().includes(categories[selection].toLowerCase()));
  return <div className="storefront">
    <section className="hero">
      <div className="shop-width hero-grid">
        <div className="intro">
          <p className="eyebrow"><span/> Meenatchi Traders</p>
          <h1>Quality Cleaning<br/>Supplies for a<br/><em>Sparkling Home</em></h1>
          <p className="lead">From industrial-strength cleaners to everyday essentials, find the right care for every corner of your home.</p>
          <div className="hero-actions">
            <Link to="/products">Shop all products <span>→</span></Link>
            <a href="#categories">Explore categories ↓</a>
          </div>
        </div>
        <div className="studio">
          <i/><i/><i/>
          <Suspense fallback={<div className="display-case" aria-label="Loading product models"/>}>
            <Showcase index={selection??0}/>
          </Suspense>
        </div>
      </div>
    </section>
    <section id="categories" className="shop-width collection">
      <div className="section-title"><h2>Shop by category</h2><Link to="/products">View all products ↗</Link></div>
      <div className="categories">
        {categories.map((name,i)=>
          <button key={name} aria-pressed={selection===i} onClick={()=>setSelection(selection===i?null:i)}>
            <svg viewBox="0 0 40 40" aria-hidden="true"><path d={symbols[i]}/></svg>
            {name}
          </button>)}
      </div>
      <div className="section-title" aria-live="polite"><h2>{selection===null?'All products':categories[selection]}</h2>
        {selection!==null && <button onClick={()=>setSelection(null)}>Clear filter ×</button>}
      </div>
      {status==='loading'?<p>Loading products…</p>:status==='error'?<p>Unable to load products. Please refresh to try again.</p>:!shown.length?<p>Currently unavailable.</p>:
        <div key={selection} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {shown.map(product=><ProductCard key={product.id} product={product}/>)}
        </div>}
    </section>
  </div>
}

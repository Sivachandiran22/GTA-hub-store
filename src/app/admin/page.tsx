'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useCurrency } from '@/context/CurrencyContext';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { GAMES, ENGINES, ASSET_SEGMENT, WORKS_ON, gameById, worksOnOf } from '@/lib/catalog';
import { youtubeId } from '@/lib/portfolio';
import { 
  ShieldAlert, 
  DollarSign, 
  ShoppingBag, 
  Users, 
  Package, 
  PlusCircle, 
  BarChart3, 
  Eye, 
  CheckCircle2, 
  AlertCircle,
  MessageSquare,
  Send
} from 'lucide-react';

interface TelemetrySummary {
  totalOrders: number;
  totalRevenue: number;
  totalCustomers: number;
  totalProducts: number;
  viewsToday?: number;
  views7?: number;
  views30?: number;
  visitors7?: number;
}

interface RecentOrderType {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  amount: number;
  status: string;
  paymentMethod?: string;
  paymentIntentId?: string | null;
  date: string;
  items?: string[];
}

interface TopProductType {
  id: string;
  title: string;
  downloads: number;
  price: number;
  category: string;
  views?: number;
  customers?: number;
}

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
}

export default function AdminDashboard() {
  const router = useRouter();
  const { user, isAuthenticated, isAdmin, token, loading: authLoading } = useAuth();

  const [activeSubTab, setActiveSubTab] = useState<'analytics' | 'visitor-analytics' | 'add-product' | 'manage-products' | 'chat-console'>('analytics');
  const [visitorStats, setVisitorStats] = useState<any>(null);
  const [visitorLoading, setVisitorLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<TelemetrySummary | null>(null);
  const [recentOrders, setRecentOrders] = useState<RecentOrderType[]>([]);
  const [topProducts, setTopProducts] = useState<TopProductType[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);

  // Manage Products State
  const [manageProductsList, setManageProductsList] = useState<any[]>([]);
  const [manageLoading, setManageLoading] = useState(false);

  // Add Product Form State
  const [formTitle, setFormTitle] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [formShortDesc, setFormShortDesc] = useState('');
  const [formLongDesc, setFormLongDesc] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formSalePrice, setFormSalePrice] = useState('');
  const [formPriceInr, setFormPriceInr] = useState('');
  const [formSalePriceInr, setFormSalePriceInr] = useState('');
  // USD and INR price boxes fill each other: typing one fills its partner when the partner
  // is empty or was filled automatically. A box the admin types in is never overwritten.
  const { inrRate } = useCurrency();
  const autoFilledRef = useRef<Set<string>>(new Set());
  const linkedPriceChange = (
    value: string,
    setSelf: (v: string) => void,
    selfKey: string,
    partnerValue: string,
    setPartner: (v: string) => void,
    partnerKey: string,
    convert: (n: number) => string
  ) => {
    setSelf(value);
    const auto = autoFilledRef.current;
    auto.delete(selfKey);
    if (partnerValue !== '' && !auto.has(partnerKey)) return;
    const n = parseFloat(value);
    if (value !== '' && Number.isFinite(n) && n > 0) {
      setPartner(convert(n));
      auto.add(partnerKey);
    } else if (auto.has(partnerKey)) {
      setPartner('');
      auto.delete(partnerKey);
    }
  };
  const usdToInr = (n: number) => String(Math.round(n * inrRate));
  const inrToUsd = (n: number) => (n / inrRate).toFixed(2);
  const [formCategory, setFormCategory] = useState('');
  const [formThumbnail, setFormThumbnail] = useState('/images/products/vehicle-default.jpg');
  const [formVersion, setFormVersion] = useState('1.0.0');
  const [formSize, setFormSize] = useState('45 MB');
  const [formRequirements, setFormRequirements] = useState('');
  const [formGuide, setFormGuide] = useState('All installation instructions are given in the mod zip folder.');
  const [formZip, setFormZip] = useState('');
  const [formIsFeatured, setFormIsFeatured] = useState(false);
  const [formIsFree, setFormIsFree] = useState(false);
  const [formGame, setFormGame] = useState('GTA5');
  const [formEngines, setFormEngines] = useState<string[]>([]);
  const [formModel3dUrl, setFormModel3dUrl] = useState('');

  // File upload state variables
  const [thumbnailUploading, setThumbnailUploading] = useState(false);
  const [formPreview, setFormPreview] = useState('');
  const [formVideo, setFormVideo] = useState('');
  const [formWorksOn, setFormWorksOn] = useState<string>('both');
  const [previewUploading, setPreviewUploading] = useState(false);
  const [zipUploading, setZipUploading] = useState(false);

  const [formSuccess, setFormSuccess] = useState(false);
  const [formError, setFormError] = useState('');
  const [editingSlug, setEditingSlug] = useState<string | null>(null);

  // Order management states
  const [denyingOrderId, setDenyingOrderId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('Your transaction ID is invalid. Please check and submit the correct payment reference.');
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [editingTxId, setEditingTxId] = useState('');

  // Live Chat Console states
  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [replyText, setReplyText] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatListLoading, setChatListLoading] = useState(false);

  const fetchConversations = async () => {
    if (!token) return;
    setChatListLoading(true);
    try {
      const res = await fetch('/api/admin/chat', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setConversations(data.conversations || []);
      }
    } catch (err) {
      console.error('Failed to fetch conversations:', err);
    } finally {
      setChatListLoading(false);
    }
  };

  const fetchChatMessages = async (userId: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/chat/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setChatMessages(data.messages || []);
      }
    } catch (err) {
      console.error('Failed to fetch chat messages:', err);
    }
  };

  const fetchVisitorStats = async () => {
    if (!token) return;
    setVisitorLoading(true);
    try {
      const res = await fetch('/api/admin/analytics/visitors', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setVisitorStats(data);
      }
    } catch (err) {
      console.error('Failed to fetch visitor stats:', err);
    } finally {
      setVisitorLoading(false);
    }
  };

  useEffect(() => {
    if (activeSubTab === 'visitor-analytics') {
      fetchVisitorStats();
    }
  }, [activeSubTab]);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedUserId || !token) return;
    const text = replyText.trim();
    setReplyText('');
    try {
      const res = await fetch(`/api/admin/chat/${selectedUserId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ message: text })
      });
      const data = await res.json();
      if (res.ok) {
        setChatMessages(prev => [...prev, data.message]);
        
        // Update sidebar snippet
        setConversations(prev =>
          prev.map(c =>
            c.userId === selectedUserId
              ? { ...c, lastMessage: text, lastMessageTime: new Date().toISOString(), isAdminSender: true }
              : c
          )
        );
      } else {
        alert(data.message || 'Failed to send reply');
      }
    } catch (err) {
      console.error('Failed to send reply:', err);
    }
  };

  // Poll active chat thread log
  useEffect(() => {
    let interval: any;
    if (activeSubTab === 'chat-console' && selectedUserId && token) {
      fetchChatMessages(selectedUserId);
      interval = setInterval(() => {
        fetchChatMessages(selectedUserId);
      }, 5000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [activeSubTab, selectedUserId, token]);

  // Load chat conversations list
  useEffect(() => {
    if (activeSubTab === 'chat-console' && token) {
      fetchConversations();
    }
  }, [activeSubTab, token]);

  // Fetch admin telemetry
  useEffect(() => {
    if (!authLoading && (!isAuthenticated || !isAdmin)) {
      router.push('/login');
      return;
    }

    if (isAuthenticated && isAdmin && token) {
      const fetchAdminData = async () => {
        setLoading(true);
        try {
          // Fetch analytics
          const res = await fetch('/api/admin/analytics', {
            headers: { Authorization: `Bearer ${token}` }
          });
          const data = await res.json();
          if (res.ok) {
            setSummary(data.summary);
            setRecentOrders(data.recentOrders || []);
            setTopProducts(data.topProducts || []);
          }

          // Fetch categories to populate dropdown
          const catRes = await fetch('/api/products');
          const catData = await catRes.json();
          if (catRes.ok) {
            setCategories(catData.categories || []);
            if (catData.categories && catData.categories.length > 0) {
              setFormCategory(catData.categories[0].id);
            }
          }
        } catch (err) {
          console.error('Failed to load admin telemetry', err);
        } finally {
          setLoading(false);
        }
      };

      fetchAdminData();
    }
  }, [isAuthenticated, isAdmin, authLoading, token, router]);

  // Autofill slug on title change
  const handleTitleChange = (val: string) => {
    setFormTitle(val);
    setFormSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''));
  };

  const handleStartEditProduct = (p: any) => {
    setFormTitle(p.title);
    setFormSlug(p.slug);
    setFormShortDesc(p.shortDescription || '');
    setFormLongDesc(p.longDescription || '');
    const isFree = p.isFree || p.price === 0;
    setFormPrice(isFree ? '0.00' : p.price.toString());
    setFormSalePrice(isFree ? '' : (p.salePrice ? p.salePrice.toString() : ''));
    setFormPriceInr(isFree || !p.priceInr ? '' : String(p.priceInr));
    autoFilledRef.current.clear();
    setFormSalePriceInr(isFree || !p.salePriceInr ? '' : String(p.salePriceInr));
    setFormCategory(p.categoryId);
    setFormThumbnail(p.thumbnailUrl || '/images/products/vehicle-default.jpg');
    setFormVersion(p.version || '1.0.0');
    setFormSize(p.downloadSize || '45 MB');
    setFormRequirements(p.requirements || '');
    setFormGuide(p.installationGuide || '');
    setFormIsFeatured(p.isFeatured || false);
    setFormIsFree(isFree);
    setFormGame(p.game || 'GTA5');
    setFormEngines(Array.isArray(p.engines) ? p.engines : []);
    setFormZip(p.zipUrl || '');
    setFormModel3dUrl(p.model3dUrl || '');
    setFormPreview(p.previewUrl || '');
    setFormVideo(p.videoUrl || '');
    setFormWorksOn(worksOnOf(p).id);
    
    setEditingSlug(p.slug);
    setActiveSubTab('add-product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEditOrDiscardDraft = () => {
    setEditingSlug(null);
    setFormTitle('');
    setFormSlug('');
    setFormShortDesc('');
    setFormLongDesc('');
    setFormPrice('');
    setFormSalePrice('');
    setFormPriceInr('');
    setFormSalePriceInr('');
    setFormRequirements('');
    setFormGuide('All installation instructions are given in the mod zip folder.');
    setFormZip('');
    setFormThumbnail('/images/products/vehicle-default.jpg');
    setFormVersion('1.0.0');
    setFormSize('45 MB');
    setFormIsFeatured(false);
    setFormIsFree(false);
    setFormGame('GTA5');
    setFormEngines([]);
    setFormModel3dUrl('');
    setFormPreview('');
    setFormVideo('');
    setFormWorksOn('both');
    
    localStorage.removeItem('gta_hub_admin_draft');
    setFormSuccess(false);
    setFormError('');
    setActiveSubTab('manage-products');
  };

  const handleCreateProductSubmit = async (e: React.FormEvent, makeVisible: boolean) => {
    e.preventDefault();
    const targetPrice = formIsFree ? 0 : parseFloat(formPrice);
    const targetSalePrice = formIsFree ? null : (formSalePrice ? parseFloat(formSalePrice) : null);
    if (formIsFree) {
      setFormPrice('0.00');
      setFormSalePrice('');
      setFormPriceInr('');
      setFormSalePriceInr('');
    }
    setFormError('');
    setFormSuccess(false);

    try {
      const url = editingSlug ? `/api/products/${editingSlug}` : '/api/products';
      const method = editingSlug ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: formTitle,
          slug: formSlug,
          shortDescription: formShortDesc,
          longDescription: formLongDesc,
          price: targetPrice,
          salePrice: targetSalePrice,
          priceInr: formIsFree ? null : formPriceInr || null,
          salePriceInr: formIsFree || targetSalePrice === null ? null : formSalePriceInr || null,
          model3dUrl: formModel3dUrl || null,
          categoryId: formCategory,
          thumbnailUrl: formThumbnail,
          previewUrl: formPreview || null,
          videoUrl: formVideo || null,
          worksOn: formWorksOn,
          version: formVersion,
          downloadSize: formSize,
          requirements: formRequirements || null,
          installationGuide: formGuide || null,
          isFeatured: formIsFeatured,
          isFree: formIsFree,
          game: formGame,
          engines: formGame === ASSET_SEGMENT ? formEngines : [],
          zipUrl: formZip,
          isVisible: makeVisible
        })
      });

      const data = await res.json();
      if (res.ok) {
        setFormSuccess(true);
        if (editingSlug) {
          setEditingSlug(null);
        } else {
          localStorage.removeItem('gta_hub_admin_draft');
        }

        // Reset form fields
        setFormTitle('');
        setFormSlug('');
        setFormShortDesc('');
        setFormLongDesc('');
        setFormPrice('');
        setFormSalePrice('');
        setFormPriceInr('');
        setFormSalePriceInr('');
        setFormRequirements('');
        setFormGuide('All installation instructions are given in the mod zip folder.');
        setFormZip('');
        setFormThumbnail('/images/products/vehicle-default.jpg');
        setFormVersion('1.0.0');
        setFormSize('45 MB');
        setFormIsFeatured(false);
        setFormIsFree(false);
        setFormGame('GTA5');
        setFormEngines([]);
        setFormModel3dUrl('');
        setFormPreview('');
        setFormVideo('');
        setFormWorksOn('both');
        
        // Refresh catalog lists
        const catRes = await fetch('/api/products');
        const catData = await catRes.json();
        if (catRes.ok) {
          setCategories(catData.categories || []);
        }
        
        const prodRes = await fetch('/api/products?showHidden=true', { headers: { Authorization: `Bearer ${token}` } });
        const prodData = await prodRes.json();
        if (prodRes.ok) {
          setManageProductsList(prodData.products || []);
        }

        const anaRes = await fetch('/api/admin/analytics', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const anaData = await anaRes.json();
        if (anaRes.ok) {
          setSummary(anaData.summary);
          setRecentOrders(anaData.recentOrders || []);
          setTopProducts(anaData.topProducts || []);
        }

        if (method === 'PATCH') {
          setTimeout(() => {
            setActiveSubTab('manage-products');
            setFormSuccess(false);
          }, 1500);
        }
      } else {
        setFormError(data.message || 'Action failed');
      }
    } catch (err) {
      setFormError('Connection error occurred');
    }
  };

  const fetchManageProducts = async () => {
    setManageLoading(true);
    try {
      const res = await fetch('/api/products?showHidden=true', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (res.ok) {
        setManageProductsList(data.products || []);
      }
    } catch (err) {
      console.error('Failed to load products for management', err);
    } finally {
      setManageLoading(false);
    }
  };

  const handleToggleVisibility = async (slug: string, currentVal: boolean) => {
    try {
      const res = await fetch(`/api/products/${slug}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ isVisible: !currentVal })
      });
      if (res.ok) {
        setManageProductsList(prev =>
          prev.map(p => (p.slug === slug ? { ...p, isVisible: !currentVal } : p))
        );
      }
    } catch (err) {
      console.error('Failed to toggle product visibility', err);
    }
  };

  // Highlight dropdown: Standard / Featured / Trending / Featured + trending, saved with the tick button
  const [highlightDraft, setHighlightDraft] = useState<Record<string, string>>({});
  const [highlightSaving, setHighlightSaving] = useState<string | null>(null);
  const [highlightSaved, setHighlightSaved] = useState<string | null>(null);

  const highlightOf = (p: { isFeatured?: boolean; isTrending?: boolean }) =>
    p.isFeatured && p.isTrending ? 'both' : p.isFeatured ? 'featured' : p.isTrending ? 'trending' : 'standard';

  const handleSaveHighlight = async (slug: string) => {
    const value = highlightDraft[slug];
    if (!value) return;
    const isFeatured = value === 'featured' || value === 'both';
    const isTrending = value === 'trending' || value === 'both';
    setHighlightSaving(slug);
    try {
      const res = await fetch(`/api/products/${slug}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ isFeatured, isTrending })
      });
      if (res.ok) {
        setManageProductsList(prev =>
          prev.map(p => (p.slug === slug ? { ...p, isFeatured, isTrending } : p))
        );
        setHighlightDraft(d => { const next = { ...d }; delete next[slug]; return next; });
        setHighlightSaved(slug);
        setTimeout(() => setHighlightSaved(s => (s === slug ? null : s)), 2000);
      } else {
        alert('Could not save. Please try again.');
      }
    } catch (err) {
      console.error('Failed to save product highlight', err);
      alert('Could not save. Please try again.');
    } finally {
      setHighlightSaving(null);
    }
  };

  const handleDeleteProduct = async (slug: string) => {
    if (!window.confirm('Are you sure you want to permanently delete this product? This will remove all associated downloads and reviews.')) return;
    try {
      const res = await fetch(`/api/products/${slug}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (res.ok) {
        setManageProductsList(prev => prev.filter(p => p.slug !== slug));
        if (summary) {
          setSummary({
            ...summary,
            totalProducts: Math.max(0, summary.totalProducts - 1)
          });
        }
      } else {
        const data = await res.json();
        alert(data.message || 'Failed to delete product');
      }
    } catch (err) {
      console.error('Failed to delete product', err);
    }
  };

  const [migratingMedia, setMigratingMedia] = useState(false);
  const handleMigrateMedia = async () => {
    if (!window.confirm('Move all images stored inside the database to cloud storage? This is safe to run more than once.')) return;
    setMigratingMedia(true);
    try {
      const res = await fetch('/api/admin/migrate-media', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Migration failed');
      const m = data.moved;
      alert(
        `Moved: ${m.products} product thumbnails, ${m.gallery} gallery images, ${m.categories} category images, ${m.blogPosts} blog images.` +
          (data.failed.length ? `\nFailed: ${data.failed.join(', ')}` : '')
      );
      fetchManageProducts();
    } catch (err) {
      alert(`Image move failed: ${(err as Error).message}`);
    } finally {
      setMigratingMedia(false);
    }
  };

  // Uploads a file straight to R2 storage: ask our API for a signed URL, then PUT the file there.
  const uploadToStorage = async (file: Blob, fileName: string, type: 'image' | 'zip') => {
    const initRes = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ type, fileName, contentType: file.type || 'application/octet-stream', size: file.size }),
    });
    const init = await initRes.json();
    if (!initRes.ok) throw new Error(init.message || 'Could not start upload');

    const putRes = await fetch(init.uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
      body: file,
    });
    if (!putRes.ok) throw new Error(`Storage rejected the upload (${putRes.status})`);
    return init as { value: string; size: string };
  };

  // Shrinks an image to at most 1200px wide and converts it to WebP before upload.
  const compressImage = (file: File): Promise<Blob> =>
    new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 1200 / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) { URL.revokeObjectURL(url); resolve(file); return; }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          URL.revokeObjectURL(url);
          resolve(blob && blob.size < file.size ? blob : file);
        }, 'image/webp', 0.82);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Failed to read image file')); };
      img.src = url;
    });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'thumbnail' | 'zip' | 'preview') => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (type === 'preview') {
      if (file.type !== 'image/gif' && file.type !== 'image/webp') {
        alert('Choose an animated GIF or WebP file.');
        return;
      }
      setPreviewUploading(true);
      try {
        // uploaded as it is: shrinking it on a canvas would keep only the first frame
        const result = await uploadToStorage(file, file.name, 'image');
        setFormPreview(result.value);
      } catch (err) {
        console.error('Animation upload failed', err);
        alert(`Animation upload failed: ${(err as Error).message}`);
      } finally {
        setPreviewUploading(false);
      }
      return;
    }

    if (type === 'thumbnail') {
      setThumbnailUploading(true);
      try {
        // a GIF is kept as it is, so it stays animated
        const blob = file.type === 'image/gif' ? file : await compressImage(file);
        const name = blob === file ? file.name : file.name.replace(/\.[^.]+$/, '') + '.webp';
        const result = await uploadToStorage(blob, name, 'image');
        setFormThumbnail(result.value);
      } catch (err) {
        console.error('Image upload failed', err);
        alert(`Image upload failed: ${(err as Error).message}`);
      } finally {
        setThumbnailUploading(false);
      }
      return;
    }

    setZipUploading(true);
    try {
      const result = await uploadToStorage(file, file.name, 'zip');
      setFormZip(result.value);
      setFormSize(result.size);
    } catch (err) {
      console.error('File upload failed', err);
      alert(`File upload failed: ${(err as Error).message}`);
    } finally {
      setZipUploading(false);
    }
  };

  const handleApproveOrder = async (orderId: string) => {
    if (!window.confirm('Are you sure you want to approve this payment? This will mark the order as COMPLETED and instantly issue download links to the customer.')) return;
    try {
      const res = await fetch(`/api/orders/${orderId}/approve`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        setRecentOrders(prev =>
          prev.map(o => (o.id === orderId ? { ...o, status: 'COMPLETED' } : o))
        );
        alert('Order successfully approved! Downloads are now active for the user.');
        
        const refreshRes = await fetch('/api/admin/analytics', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const refreshData = await refreshRes.json();
        if (refreshRes.ok) {
          setSummary(refreshData.summary);
        }
      } else {
        alert(data.message || 'Failed to approve order');
      }
    } catch (err) {
      console.error('Failed to approve order', err);
      alert('Connection error occurred');
    }
  };

  const handleDenyOrder = async (orderId: string, reason: string) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ reason })
      });
      const data = await res.json();
      if (res.ok) {
        setRecentOrders(prev =>
          prev.map(o => (o.id === orderId ? { ...o, status: 'CANCELLED', rejectionReason: reason } : o))
        );
        setDenyingOrderId(null);
        alert('Order has been rejected/denied. The customer has been notified with your reason.');
        
        const refreshRes = await fetch('/api/admin/analytics', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const refreshData = await refreshRes.json();
        if (refreshRes.ok) {
          setSummary(refreshData.summary);
        }
      } else {
        alert(data.message || 'Failed to reject order');
      }
    } catch (err) {
      console.error('Failed to reject order', err);
      alert('Connection error occurred');
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!window.confirm('Are you sure you want to cancel this order? This will mark the order as CANCELLED.')) return;
    try {
      const res = await fetch(`/api/orders/${orderId}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ reason: 'Order cancelled by Administrator' })
      });
      const data = await res.json();
      if (res.ok) {
        setRecentOrders(prev =>
          prev.map(o => (o.id === orderId ? { ...o, status: 'CANCELLED', rejectionReason: 'Order cancelled by Administrator' } : o))
        );
        alert('Order successfully cancelled.');
        
        const refreshRes = await fetch('/api/admin/analytics', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const refreshData = await refreshRes.json();
        if (refreshRes.ok) {
          setSummary(refreshData.summary);
        }
      } else {
        alert(data.message || 'Failed to cancel order');
      }
    } catch (err) {
      console.error('Failed to cancel order', err);
      alert('Connection error occurred');
    }
  };

  const handleUpdateOrderTxId = async (orderId: string, transactionId: string) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/update-txid`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ transactionId })
      });
      const data = await res.json();
      if (res.ok) {
        setRecentOrders(prev =>
          prev.map(o => (o.id === orderId ? { ...o, paymentIntentId: transactionId } : o))
        );
        setEditingOrderId(null);
        alert('Transaction Reference (UTR/TxID) updated successfully!');
      } else {
        alert(data.message || 'Failed to update transaction ID');
      }
    } catch (err) {
      console.error('Failed to update transaction ID', err);
      alert('Connection error occurred');
    }
  };

  // Load draft from localStorage on mount
  useEffect(() => {
    try {
      const savedDraft = localStorage.getItem('gta_hub_admin_draft');
      if (savedDraft) {
        const draft = JSON.parse(savedDraft);
        if (draft.title) setFormTitle(draft.title);
        if (draft.slug) setFormSlug(draft.slug);
        if (draft.shortDesc) setFormShortDesc(draft.shortDesc);
        if (draft.longDesc) setFormLongDesc(draft.longDesc);
        if (draft.price) setFormPrice(draft.price);
        if (draft.salePrice !== undefined) setFormSalePrice(draft.salePrice);
        if (draft.priceInr !== undefined) setFormPriceInr(draft.priceInr);
        if (draft.salePriceInr !== undefined) setFormSalePriceInr(draft.salePriceInr);
        if (draft.category) setFormCategory(draft.category);
        if (draft.thumbnail) setFormThumbnail(draft.thumbnail);
        if (draft.version) setFormVersion(draft.version);
        if (draft.size) setFormSize(draft.size);
        if (draft.requirements) setFormRequirements(draft.requirements);
        if (draft.guide) setFormGuide(draft.guide);
        if (draft.zip) setFormZip(draft.zip);
        if (draft.isFeatured !== undefined) setFormIsFeatured(draft.isFeatured);
        if (draft.isFree !== undefined) {
          setFormIsFree(draft.isFree);
          if (draft.isFree) {
            setFormPrice('0.00');
            setFormSalePrice('');
            setFormPriceInr('');
            setFormSalePriceInr('');
          }
        }
        if (draft.game) setFormGame(draft.game);
        if (draft.model3dUrl) setFormModel3dUrl(draft.model3dUrl);
        if (draft.preview) setFormPreview(draft.preview);
        if (draft.video) setFormVideo(draft.video);
        if (draft.worksOn) setFormWorksOn(draft.worksOn);
      }
    } catch (err) {
      console.error('Failed to restore draft from localStorage', err);
    }
  }, []);

  // Auto-save draft on form field changes
  useEffect(() => {
    if (formTitle || formShortDesc || formLongDesc || formZip || formThumbnail !== '/images/products/vehicle-default.jpg') {
      const draft = {
        title: formTitle,
        slug: formSlug,
        shortDesc: formShortDesc,
        longDesc: formLongDesc,
        price: formPrice,
        salePrice: formSalePrice,
        priceInr: formPriceInr,
        salePriceInr: formSalePriceInr,
        category: formCategory,
        thumbnail: formThumbnail,
        version: formVersion,
        size: formSize,
        requirements: formRequirements,
        guide: formGuide,
        zip: formZip,
        isFeatured: formIsFeatured,
        isFree: formIsFree,
        game: formGame,
        model3dUrl: formModel3dUrl,
        preview: formPreview,
        video: formVideo,
        worksOn: formWorksOn
      };
      localStorage.setItem('gta_hub_admin_draft', JSON.stringify(draft));
    }
  }, [
    formTitle, formSlug, formShortDesc, formLongDesc, formPrice, formSalePrice, formPriceInr, formSalePriceInr,
    formCategory, formThumbnail, formVersion, formSize, formRequirements, formGuide,
    formZip, formIsFeatured, formIsFree, formGame, formModel3dUrl, formPreview, formVideo, formWorksOn
  ]);

  // Auto-fetch file size when the ZIP URL is updated (e.g. pasted Google Drive / Dropbox link)
  useEffect(() => {
    if (!formZip) return;
    if (formZip.startsWith('http://') || formZip.startsWith('https://')) {
      const fetchSize = async () => {
        try {
          const res = await fetch(`/api/admin/fetch-size?url=${encodeURIComponent(formZip)}`, { headers: { Authorization: `Bearer ${token}` } });
          const data = await res.json();
          if (res.ok) {
            if (data.size) {
              setFormSize(data.size);
            }
            setFormError('');
          } else {
            setFormError(data.error || 'The secure file link could not be validated. Make sure the file sharing is public!');
          }
        } catch (err) {
          console.error('Failed to auto-fetch file size', err);
        }
      };
      fetchSize();
    }
  }, [formZip]);

  const handleClearDraft = () => {
    if (window.confirm('Are you sure you want to discard your draft and start over?')) {
      localStorage.removeItem('gta_hub_admin_draft');
      setFormTitle('');
      setFormSlug('');
      setFormShortDesc('');
      setFormLongDesc('');
      setFormPrice('');
      setFormSalePrice('');
      setFormPriceInr('');
      setFormSalePriceInr('');
      setFormRequirements('');
      setFormGuide('All installation instructions are given in the mod zip folder.');
      setFormZip('');
      setFormThumbnail('/images/products/vehicle-default.jpg');
      setFormVersion('1.0.0');
      setFormSize('45 MB');
      setFormIsFeatured(false);
      setFormIsFree(false);
      setFormGame('GTA5');
      setFormEngines([]);
      setFormPreview('');
      setFormVideo('');
      setFormWorksOn('both');
    }
  };

  useEffect(() => {
    if (activeSubTab === 'manage-products' && token) {
      fetchManageProducts();
    }
  }, [activeSubTab, token]);

  if (authLoading || !isAuthenticated || !isAdmin) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-20 text-center text-xs text-gray-500 uppercase tracking-widest">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-brand-green border-t-transparent mb-4"></div>
        <div>Checking your admin access...</div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header banner */}
      <div className="rounded-lg bg-brand-card/90 border border-brand-green/20 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-green/10 text-brand-green">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-lg font-black text-white uppercase">Admin</h1>
            <p className="text-xs text-gray-500">Sales, visits, products and support in one place</p>
          </div>
        </div>

        {/* Console Nav buttons */}
        <div className="flex flex-wrap gap-3 text-xs font-bold uppercase tracking-wide">
          <a href="/" className="rounded px-4 py-2 transition-all bg-white/5 text-gray-300 hover:text-white">
            Home
          </a>
          <a href="/admin/custom-orders" className="rounded px-4 py-2 transition-all bg-brand-orange/15 text-brand-orange hover:bg-brand-orange hover:text-black">
            Custom orders
          </a>
          <a href="/admin/portfolio" className="rounded px-4 py-2 transition-all bg-brand-orange/15 text-brand-orange hover:bg-brand-orange hover:text-black">
            Portfolio
          </a>
          <a href="/admin/coupons" className="rounded px-4 py-2 transition-all bg-brand-orange/15 text-brand-orange hover:bg-brand-orange hover:text-black">
            Coupons
          </a>
          <a href="/admin/payments" className="rounded px-4 py-2 transition-all bg-brand-orange/15 text-brand-orange hover:bg-brand-orange hover:text-black">
            Payments
          </a>
          <a href="/admin/marketing" className="rounded px-4 py-2 transition-all bg-brand-orange/15 text-brand-orange hover:bg-brand-orange hover:text-black">
            Marketing
          </a>
          <a href="/admin/admins" className="rounded px-4 py-2 transition-all bg-brand-orange/15 text-brand-orange hover:bg-brand-orange hover:text-black">
            Admins
          </a>
          <button
            onClick={() => setActiveSubTab('analytics')}
            className={`rounded px-4 py-2 transition-all ${
              activeSubTab === 'analytics'
                ? 'bg-brand-green text-black'
                : 'bg-white/5 text-gray-400 hover:text-white'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveSubTab('visitor-analytics')}
            className={`rounded px-4 py-2 transition-all ${
              activeSubTab === 'visitor-analytics'
                ? 'bg-brand-green text-black'
                : 'bg-white/5 text-gray-400 hover:text-white'
            }`}
          >
            Page visits
          </button>
          <button
            onClick={() => setActiveSubTab('add-product')}
            className={`rounded px-4 py-2 transition-all ${
              activeSubTab === 'add-product'
                ? 'bg-brand-green text-black'
                : 'bg-white/5 text-gray-400 hover:text-white'
            }`}
          >
            Add product
          </button>
          <button
            onClick={() => setActiveSubTab('manage-products')}
            className={`rounded px-4 py-2 transition-all ${
              activeSubTab === 'manage-products'
                ? 'bg-brand-green text-black'
                : 'bg-white/5 text-gray-400 hover:text-white'
            }`}
          >
            Manage products
          </button>
          <button
            onClick={() => setActiveSubTab('chat-console')}
            className={`rounded px-4 py-2 transition-all ${
              activeSubTab === 'chat-console'
                ? 'bg-brand-green text-black'
                : 'bg-white/5 text-gray-400 hover:text-white'
            }`}
          >
            Support chat
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-xs text-gray-500 uppercase tracking-widest animate-pulse">
          Loading...
        </div>
      ) : (
        <>
          {/* Analytics Sub Tab */}
          {activeSubTab === 'analytics' && summary && (
            <div className="space-y-10">
              {/* Sales and traffic at a glance */}
              <section className="space-y-4">
                <h2 className="text-sm font-bold text-white">Sales</h2>
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  {[
                    { label: 'Revenue (paid orders)', value: `$${summary.totalRevenue.toFixed(2)}`, icon: DollarSign },
                    { label: 'Paid orders', value: summary.totalOrders, icon: ShoppingBag },
                    { label: 'Customers', value: summary.totalCustomers, icon: Users },
                    { label: 'Products', value: summary.totalProducts, icon: Package },
                  ].map((widget) => (
                    <div key={widget.label} className="rounded-lg bg-brand-card border border-white/5 p-5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-gray-400">{widget.label}</span>
                        <widget.icon className="h-4 w-4 text-brand-green" aria-hidden />
                      </div>
                      <p className="font-display text-2xl font-black text-white">{widget.value}</p>
                    </div>
                  ))}
                </div>
                <h2 className="pt-2 text-sm font-bold text-white">Page visits</h2>
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  {[
                    { label: 'Visits today', value: summary.viewsToday ?? 0 },
                    { label: 'Visits, last 7 days', value: summary.views7 ?? 0 },
                    { label: 'Visitors, last 7 days', value: summary.visitors7 ?? 0 },
                    { label: 'Visits, last 30 days', value: summary.views30 ?? 0 },
                  ].map((widget) => (
                    <div key={widget.label} className="rounded-lg bg-brand-card border border-white/5 p-5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-gray-400">{widget.label}</span>
                        <Eye className="h-4 w-4 text-brand-orange" aria-hidden />
                      </div>
                      <p className="font-display text-2xl font-black text-white">{widget.value.toLocaleString()}</p>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-gray-500">
                  A visit is one person opening one page. Reloads within 30 minutes, bots and your admin pages are not counted.{' '}
                  <button type="button" onClick={() => setActiveSubTab('visitor-analytics')} className="text-brand-green underline underline-offset-2">See every page</button>
                </p>
              </section>

              {/* Recent orders */}
              <section className="space-y-4">
                <h2 className="text-sm font-bold text-white">Recent orders</h2>
                {recentOrders.length > 0 ? (
                  <ul className="divide-y divide-white/5 rounded-lg border border-white/5 bg-brand-card/45 text-sm">
                    {recentOrders.map((o) => (
                      <li key={o.id} className="grid gap-4 p-4 md:grid-cols-12 md:items-center">
                        <div className="md:col-span-3 min-w-0">
                          <p className="font-mono text-xs font-bold text-white break-all">{o.orderNumber}</p>
                          <p className="mt-1 text-xs text-gray-500">{new Date(o.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</p>
                        </div>
                        <div className="md:col-span-3 min-w-0">
                          <p className="font-bold text-white truncate">{o.customerName}</p>
                          <p className="text-xs text-gray-500 truncate">{o.customerEmail}</p>
                        </div>
                        <div className="md:col-span-3 min-w-0">
                          {o.items && o.items.length > 0 ? (
                            o.items.map((item, idx) => (
                              <p key={idx} className="text-gray-300 truncate" title={item}>{item}</p>
                            ))
                          ) : (
                            <p className="text-gray-500">No items</p>
                          )}
                          <p className="mt-1 text-xs text-gray-500 truncate">
                            {o.paymentMethod || 'Manual'}
                            {o.paymentIntentId ? <> · <span className="font-mono select-all">{o.paymentIntentId}</span></> : null}
                          </p>
                        </div>
                        <div className="md:col-span-3 flex flex-wrap items-center gap-2 md:justify-end">
                          <span className="font-bold text-white">${o.amount.toFixed(2)}</span>
                          <span className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                            o.status === 'COMPLETED'
                              ? 'bg-emerald-500/10 text-emerald-400'
                              : o.status === 'CANCELLED'
                              ? 'bg-red-500/10 text-red-400'
                              : 'bg-brand-orange/15 text-brand-orange'
                          }`}>
                            {o.status === 'COMPLETED' ? 'Paid' : o.status === 'CANCELLED' ? 'Cancelled' : 'Waiting for check'}
                          </span>
                          {o.status === 'PENDING' && (
                            <div className="flex w-full flex-wrap gap-2 md:justify-end">
                              <button onClick={() => handleApproveOrder(o.id)} className="rounded bg-brand-green px-3 py-1.5 text-xs font-bold text-black hover:opacity-90">
                                Approve
                              </button>
                              <button
                                onClick={() => {
                                  setDenyingOrderId(o.id);
                                  setRejectionReason('Your transaction ID is invalid. Please check and submit the correct payment reference.');
                                }}
                                className="rounded border border-brand-orange/30 px-3 py-1.5 text-xs font-bold text-brand-orange hover:bg-brand-orange hover:text-black"
                              >
                                Deny
                              </button>
                              <button
                                onClick={() => {
                                  setEditingOrderId(o.id);
                                  setEditingTxId(o.paymentIntentId || '');
                                }}
                                className="rounded border border-white/10 px-3 py-1.5 text-xs font-bold text-gray-300 hover:text-white"
                              >
                                Edit ID
                              </button>
                              <button onClick={() => handleCancelOrder(o.id)} className="rounded border border-red-500/20 px-3 py-1.5 text-xs font-bold text-red-400 hover:bg-red-600 hover:text-white">
                                Cancel
                              </button>
                            </div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-500">No orders yet.</p>
                )}
              </section>

              {/* Products */}
              <section className="space-y-4">
                <h2 className="text-sm font-bold text-white">Top products</h2>
                <div className="overflow-x-auto rounded-lg border border-white/5 bg-brand-card/45">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-white/5 text-xs text-gray-400">
                        <th scope="col" className="p-4 font-medium">Product</th>
                        <th scope="col" className="p-4 font-medium text-right">Page views</th>
                        <th scope="col" className="p-4 font-medium text-right">Customers</th>
                        <th scope="col" className="p-4 font-medium text-right">Download clicks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-gray-300">
                      {topProducts.map((p) => (
                        <tr key={p.id}>
                          <td className="p-4">
                            <p className="font-bold text-white">{p.title}</p>
                            <p className="text-xs text-gray-500">{p.category} · {p.price > 0 ? `$${p.price.toFixed(2)}` : 'Free'}</p>
                          </td>
                          <td className="p-4 text-right tabular-nums">{(p.views ?? 0).toLocaleString()}</td>
                          <td className="p-4 text-right tabular-nums font-bold text-white">{p.customers ?? 0}</td>
                          <td className="p-4 text-right tabular-nums">{p.downloads}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-gray-500">
                  Customers counts each person once, the number shown on the shop. Download clicks includes repeat downloads. Your own admin test downloads are not counted.
                </p>
              </section>
            </div>
          )}

          {/* Visitor Analytics Sub Tab */}
          {activeSubTab === 'visitor-analytics' && (
            <div className="space-y-8">
              {visitorLoading || !visitorStats ? (
                <div className="text-center py-12 text-xs text-gray-500 uppercase tracking-widest animate-pulse">
                  Retrieving visitor registry telemetry...
                </div>
              ) : (
                <div className="space-y-8">
                  {/* Stats Grid */}
                  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    {[
                      { label: 'Total Page Views', value: visitorStats.totalPageViews, icon: Eye, color: 'text-brand-green' },
                      { label: 'Unique Visitors', value: visitorStats.totalUniqueVisitors, icon: Users, color: 'text-brand-green' },
                      { label: 'Views / Visitor Ratio', value: visitorStats.totalUniqueVisitors > 0 ? (visitorStats.totalPageViews / visitorStats.totalUniqueVisitors).toFixed(2) : '0.00', icon: BarChart3, color: 'text-brand-orange' },
                      { label: 'Tracking Frequency', value: 'Live 7-Day', icon: ShieldAlert, color: 'text-brand-orange' },
                    ].map((widget, idx) => (
                      <div key={idx} className="rounded-lg bg-brand-card border border-white/5 p-6 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">{widget.label}</span>
                          <widget.icon className={`h-4 w-4 ${widget.color}`} />
                        </div>
                        <p className="font-display text-2xl font-black text-white">{widget.value}</p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
                    {/* Top Visited Pages (Left 2 cols) */}
                    <div className="lg:col-span-2 space-y-4">
                      <h2 className="font-display text-xs font-bold uppercase text-white tracking-widest border-b border-white/5 pb-2">
                        Top Visited Paths (Most Hits)
                      </h2>
                      <div className="overflow-x-auto rounded-lg border border-white/5 bg-brand-card/45 text-xs">
                        <table className="w-full border-collapse text-left">
                          <thead>
                            <tr className="border-b border-white/5 bg-black/40 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                              <th className="p-4">Route Path</th>
                              <th className="p-4">Visitor hit count</th>
                              <th className="p-4 text-right">Traffic Share</th>
                            </tr>
                          </thead>
                          <tbody>
                            {visitorStats.topPages.length > 0 ? (
                              visitorStats.topPages.map((item: any, idx: number) => {
                                const total = visitorStats.totalPageViews || 1;
                                const pct = ((item.count / total) * 100).toFixed(1);
                                return (
                                  <tr key={idx} className="border-b border-white/5 last:border-0 hover:bg-white/5">
                                    <td className="p-4 font-mono text-gray-300 select-all">{item.path}</td>
                                    <td className="p-4 font-bold text-white">{item.count}</td>
                                    <td className="p-4 text-right">
                                      <div className="flex items-center justify-end space-x-2">
                                        <span className="text-gray-400 font-bold">{pct}%</span>
                                        <div className="w-16 bg-white/5 h-1.5 rounded-full overflow-hidden">
                                          <div className="bg-brand-green h-full" style={{ width: `${pct}%` }} />
                                        </div>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })
                            ) : (
                              <tr>
                                <td colSpan={3} className="p-4 text-center text-gray-500 uppercase tracking-widest py-8">
                                  No route logs detected.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* 7-Day Traffic Stats (Right 1 col) */}
                    <div className="space-y-4">
                      <h2 className="font-display text-xs font-bold uppercase text-white tracking-widest border-b border-white/5 pb-2">
                        7-Day Telemetry Chart
                      </h2>
                      <div className="rounded-lg border border-white/5 bg-brand-card/45 p-4 space-y-4 text-xs">
                        {visitorStats.trafficHistory.map((day: any, idx: number) => {
                          const maxViews = Math.max(...visitorStats.trafficHistory.map((d: any) => d.pageViews)) || 1;
                          const fillPct = ((day.pageViews / maxViews) * 100).toFixed(0);
                          return (
                            <div key={idx} className="space-y-1">
                              <div className="flex justify-between text-[10px] text-gray-400">
                                <span>{day.date}</span>
                                <span className="font-bold text-brand-green">
                                  {day.pageViews} views / {day.uniqueVisitors} unique
                                </span>
                              </div>
                              <div className="w-full bg-white/5 h-2 rounded overflow-hidden">
                                <div className="bg-brand-orange h-full rounded" style={{ width: `${fillPct}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Recent 10 Visitor Logs */}
                  <div className="space-y-4">
                    <h2 className="font-display text-xs font-bold uppercase text-white tracking-widest border-b border-white/5 pb-2">
                      Recent Visitor Logs (Realtime Activity)
                    </h2>
                    <div className="overflow-x-auto rounded-lg border border-white/5 bg-brand-card/45 text-xs">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="border-b border-white/5 bg-black/40 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                            <th className="p-4">Time</th>
                            <th className="p-4">Visitor Hashed IP</th>
                            <th className="p-4">Path Route</th>
                            <th className="p-4">User Agent Client</th>
                          </tr>
                        </thead>
                        <tbody>
                          {visitorStats.recentLogs.length > 0 ? (
                            visitorStats.recentLogs.map((log: any, idx: number) => (
                              <tr key={idx} className="border-b border-white/5 last:border-0 hover:bg-white/5">
                                <td className="p-4 text-gray-400 font-mono">
                                  {new Date(log.createdAt).toLocaleTimeString()}
                                </td>
                                <td className="p-4 font-mono text-gray-500 select-all">{log.ipHash}</td>
                                <td className="p-4 font-mono text-white select-all">{log.path}</td>
                                <td className="p-4 text-gray-400 font-sans truncate max-w-[250px]" title={log.userAgent}>
                                  {log.userAgent}
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={4} className="p-4 text-center text-gray-500 uppercase tracking-widest py-8">
                                No page hits recorded.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Add Product Sub Tab */}
          {activeSubTab === 'add-product' && (
            <div className="rounded-lg bg-brand-card border border-white/5 p-6 max-w-3xl mx-auto space-y-6">
              <h2 className="font-display text-sm font-bold uppercase text-white tracking-wider flex items-center space-x-1.5 border-b border-white/5 pb-3">
                <PlusCircle className="h-4 w-4 text-brand-green" />
                <span>{editingSlug ? `Edit Modification: ${formTitle}` : 'Upload Mod Asset to Database'}</span>
              </h2>

              <form onSubmit={(e) => handleCreateProductSubmit(e, true)} className="space-y-4 text-xs">
                {/* Product Name & Slug */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-gray-400">Mod Display Title</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Mercedes Benz AMG G63 v2"
                      value={formTitle}
                      onChange={(e) => handleTitleChange(e.target.value)}
                      className="w-full rounded bg-black/60 border border-white/10 px-3 py-2.5 text-white focus:border-brand-green focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-gray-400">URL Slug (Auto Generated)</label>
                    <input
                      type="text"
                      required
                      value={formSlug}
                      onChange={(e) => setFormSlug(e.target.value)}
                      className="w-full rounded bg-black/60 border border-white/10 px-3 py-2.5 text-white focus:border-brand-green focus:outline-none font-mono"
                    />
                  </div>
                </div>

                {/* Short and Long Description */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-gray-400">Short Summary description</label>
                  <input
                    type="text"
                    required
                    placeholder="Brief 1-sentence sales pitch..."
                    value={formShortDesc}
                    onChange={(e) => setFormShortDesc(e.target.value)}
                    className="w-full rounded bg-black/60 border border-white/10 px-3 py-2.5 text-white focus:border-brand-green focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-gray-400">Long Description (Markdown/HTML supported)</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Enter features, characteristics, customizable parts..."
                    value={formLongDesc}
                    onChange={(e) => setFormLongDesc(e.target.value)}
                    className="w-full rounded bg-black/60 border border-white/10 p-3 text-white focus:border-brand-green focus:outline-none"
                  />
                </div>

                {/* Indian rupee prices (optional): shown to INR visitors and charged by Razorpay */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-gray-400">Price (₹ INR, Optional)</label>
                    <input
                      type="number"
                      step="1"
                      min="1"
                      disabled={formIsFree}
                      placeholder={formIsFree ? 'Free Item' : 'Fills from the USD price'}
                      value={formIsFree ? '' : formPriceInr}
                      onChange={(e) => linkedPriceChange(e.target.value, setFormPriceInr, 'priceInr', formPrice, setFormPrice, 'price', inrToUsd)}
                      className="w-full rounded bg-black/60 border border-white/10 px-3 py-2.5 text-white focus:border-brand-green focus:outline-none disabled:opacity-50"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-gray-400">Sale price (₹ INR, Optional)</label>
                    <input
                      type="number"
                      step="1"
                      min="1"
                      disabled={formIsFree}
                      placeholder={formIsFree ? 'Free Item' : 'Leave blank if no discount'}
                      value={formIsFree ? '' : formSalePriceInr}
                      onChange={(e) => linkedPriceChange(e.target.value, setFormSalePriceInr, 'salePriceInr', formSalePrice, setFormSalePrice, 'salePrice', inrToUsd)}
                      className="w-full rounded bg-black/60 border border-white/10 px-3 py-2.5 text-white focus:border-brand-green focus:outline-none disabled:opacity-50"
                    />
                  </div>
                  <p className="sm:col-span-2 self-end pb-2.5 text-[12px] text-gray-400">
                    Type a price in either currency and the empty box fills in at today&apos;s rate (1 USD = ₹{Math.round(inrRate * 100) / 100}). Change any box to set your own amount. Indian buyers see and pay the rupee prices.
                  </p>
                </div>

                {/* Price, Category, and Segment */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-gray-400">Price ($ USD)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      disabled={formIsFree}
                      value={formPrice}
                      onChange={(e) => linkedPriceChange(e.target.value, setFormPrice, 'price', formPriceInr, setFormPriceInr, 'priceInr', usdToInr)}
                      className="w-full rounded bg-black/60 border border-white/10 px-3 py-2.5 text-white focus:border-brand-green focus:outline-none disabled:opacity-50"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-gray-400">Sale price ($ USD, Optional)</label>
                    <input
                      type="number"
                      step="0.01"
                      disabled={formIsFree}
                      placeholder={formIsFree ? 'Free Item (No Sale Price)' : 'Leave blank if no discount'}
                      value={formIsFree ? '' : formSalePrice}
                      onChange={(e) => linkedPriceChange(e.target.value, setFormSalePrice, 'salePrice', formSalePriceInr, setFormSalePriceInr, 'salePriceInr', usdToInr)}
                      className="w-full rounded bg-black/60 border border-white/10 px-3 py-2.5 text-white focus:border-brand-green focus:outline-none disabled:opacity-50"
                    />
                  </div>

                  {/* Category Dropdown */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-gray-400">Asset Category</label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full rounded bg-black/60 border border-white/10 px-3 py-2.5 text-white focus:border-brand-green focus:outline-none"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Game Segment Dropdown */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-gray-400">Game / Asset Type</label>
                    <select
                      value={formGame}
                      onChange={(e) => setFormGame(e.target.value)}
                      className="w-full rounded bg-black/60 border border-white/10 px-3 py-2.5 text-white focus:border-brand-green focus:outline-none"
                    >
                      {GAMES.map((g) => (
                        <option key={g.id} value={g.id}>{g.label}</option>
                      ))}
                    </select>
                    {gameById(formGame)?.gtaCompat && (
                      <select
                        aria-label="Works on"
                        value={formWorksOn}
                        onChange={(e) => setFormWorksOn(e.target.value)}
                        className="mt-2 w-full rounded bg-black/60 border border-white/10 px-3 py-2.5 text-white focus:border-brand-green focus:outline-none"
                      >
                        {WORKS_ON.map((w) => (
                          <option key={w.id} value={w.id}>Works on: {w.label}</option>
                        ))}
                      </select>
                    )}
                    {formGame === ASSET_SEGMENT && (
                      <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1">
                        {ENGINES.map((eng) => (
                          <label key={eng.id} className="flex items-center space-x-1 text-[10px] text-gray-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={formEngines.includes(eng.id)}
                              onChange={(e) =>
                                setFormEngines((prev) =>
                                  e.target.checked ? [...prev, eng.id] : prev.filter((x) => x !== eng.id)
                                )
                              }
                              className="h-3 w-3"
                            />
                            <span>{eng.label}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Toggles (Featured, Free) */}
                <div className="grid grid-cols-2 gap-4 p-3 bg-black/40 rounded border border-white/5">
                  <label className="flex items-center space-x-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formIsFeatured}
                      onChange={(e) => setFormIsFeatured(e.target.checked)}
                      className="h-4 w-4 rounded border-white/10 bg-black checked:bg-brand-green text-brand-green focus:ring-0 focus:ring-offset-0"
                    />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-300">Feature on Homepage</span>
                  </label>

                  <label className="flex items-center space-x-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formIsFree}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setFormIsFree(checked);
                        if (checked) {
                          setFormPrice('0.00');
                          setFormSalePrice('');
                          setFormPriceInr('');
                          setFormSalePriceInr('');
                        }
                      }}
                      className="h-4 w-4 rounded border-white/10 bg-black checked:bg-brand-green text-brand-green focus:ring-0 focus:ring-offset-0"
                    />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-300">Free Download Item</span>
                  </label>
                </div>

                {/* Requirements & Installation Guides */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-gray-400">System / Mod Requirements</label>
                    <input
                      type="text"
                      placeholder="e.g. OpenIV, FiveM server build 2372"
                      value={formRequirements}
                      onChange={(e) => setFormRequirements(e.target.value)}
                      className="w-full rounded bg-black/60 border border-white/10 px-3 py-2.5 text-white focus:border-brand-green focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-gray-400">Installation Guide Instructions</label>
                    <textarea
                      rows={2}
                      placeholder="1. Drop files to dlcpacks... 2. Add line to dlclist.xml..."
                      value={formGuide}
                      onChange={(e) => setFormGuide(e.target.value)}
                      className="w-full rounded bg-black/60 border border-white/10 p-3 text-white focus:border-brand-green focus:outline-none font-mono"
                    />
                  </div>
                </div>

                {/* Metadata details (Thumbnail, Size, ZIP path) */}
                {/* Metadata details (Thumbnail, Size, ZIP path) */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-gray-400">Thumbnail Cover Image</label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="text"
                        required
                        placeholder="/images/products/vehicle-default.jpg"
                        value={formThumbnail}
                        onChange={(e) => setFormThumbnail(e.target.value)}
                        className="w-full rounded bg-black/60 border border-white/10 px-3 py-2.5 text-[11px] text-white focus:border-brand-green focus:outline-none font-mono"
                      />
                      <label className="rounded bg-brand-green px-3 py-2.5 text-[10px] font-bold text-black uppercase cursor-pointer hover:bg-opacity-90 flex-shrink-0 flex items-center justify-center min-w-[70px]">
                        {thumbnailUploading ? '...' : 'Browse'}
                        <input
                          type="file"
                          accept="image/*"
                          disabled={thumbnailUploading}
                          onChange={(e) => handleFileUpload(e, 'thumbnail')}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-gray-400">Download ZIP Size (Calculated)</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 45 MB"
                      value={formSize}
                      onChange={(e) => setFormSize(e.target.value)}
                      className="w-full rounded bg-black/60 border border-white/10 px-3 py-2.5 text-white focus:border-brand-green focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-gray-400">Secure ZIP File</label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="text"
                        required
                        placeholder="Upload a file, or paste a link"
                        value={formZip}
                        onChange={(e) => setFormZip(e.target.value)}
                        className="w-full rounded bg-black/60 border border-white/10 px-3 py-2.5 text-[11px] text-white focus:border-brand-green focus:outline-none font-mono"
                      />
                      <label className="rounded bg-brand-green px-3 py-2.5 text-[10px] font-bold text-black uppercase cursor-pointer hover:bg-opacity-90 flex-shrink-0 flex items-center justify-center min-w-[70px]">
                        {zipUploading ? '...' : 'Browse'}
                        <input
                          type="file"
                          accept=".zip,.rar,.7z"
                          disabled={zipUploading}
                          onChange={(e) => handleFileUpload(e, 'zip')}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-gray-400">3D Preview Model (.glb) URL</label>
                    <input
                      type="text"
                      placeholder="Paste link to .glb model"
                      value={formModel3dUrl}
                      onChange={(e) => setFormModel3dUrl(e.target.value)}
                      className="w-full rounded bg-black/60 border border-white/10 px-3 py-2.5 text-[11px] text-white focus:border-brand-green focus:outline-none font-mono"
                    />
                  </div>
                </div>

                {/* YouTube video: a tile under the main picture on the product page */}
                <div className="space-y-1">
                  <label htmlFor="form-video" className="text-[10px] font-bold uppercase text-gray-400">YouTube video link (optional)</label>
                  <input
                    id="form-video"
                    type="text"
                    placeholder="https://youtu.be/..."
                    value={formVideo}
                    onChange={(e) => setFormVideo(e.target.value)}
                    className="w-full rounded bg-black/60 border border-white/10 px-3 py-2.5 text-[11px] text-white focus:border-brand-green focus:outline-none font-mono"
                  />
                  {formVideo.trim() && !youtubeId(formVideo) && (
                    <p className="text-[11px] text-brand-orange">This is not a YouTube video link, so it will not be saved.</p>
                  )}
                </div>

                {/* Animated preview: plays on hover in the shop tiles and first on the product page */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-gray-400">Animation (GIF or animated WebP, optional)</label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      placeholder="Upload a GIF of the ped moving, under 3 MB is best"
                      value={formPreview}
                      onChange={(e) => setFormPreview(e.target.value)}
                      className="w-full rounded bg-black/60 border border-white/10 px-3 py-2.5 text-[11px] text-white focus:border-brand-green focus:outline-none font-mono"
                    />
                    <label className="rounded bg-brand-green px-3 py-2.5 text-[10px] font-bold text-black uppercase cursor-pointer hover:bg-opacity-90 flex-shrink-0 flex items-center justify-center min-w-[70px]">
                      {previewUploading ? '...' : 'Browse'}
                      <input
                        type="file"
                        accept="image/gif,image/webp"
                        disabled={previewUploading}
                        onChange={(e) => handleFileUpload(e, 'preview')}
                        className="hidden"
                      />
                    </label>
                    {formPreview && (
                      <button
                        type="button"
                        onClick={() => setFormPreview('')}
                        className="rounded border border-white/10 px-3 py-2.5 text-[10px] font-bold uppercase text-gray-300 hover:text-white flex-shrink-0"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  {formPreview && (
                    <img src={formPreview} alt="Animation preview" className="mt-2 h-28 w-28 rounded border border-white/10 object-cover" />
                  )}
                </div>

                {formError && (
                  <p className="text-xs font-bold text-brand-orange flex items-center space-x-1">
                    <AlertCircle className="h-4 w-4" />
                    <span>{formError}</span>
                  </p>
                )}
                {formSuccess && (
                  <p className="text-xs font-bold text-brand-green flex items-center space-x-1">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Product catalog record created and published successfully!</span>
                  </p>
                )}

                <div className="flex flex-wrap gap-4 pt-2">
                  <button
                    type="submit"
                    className="rounded bg-brand-green px-6 py-3 text-xs font-black uppercase text-black tracking-wider shadow-md hover:bg-opacity-95"
                  >
                    {editingSlug ? 'Update & Publish' : 'Publish Mod to Store'}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleCreateProductSubmit(e, false)}
                    className="rounded bg-brand-orange px-6 py-3 text-xs font-black uppercase text-black tracking-wider shadow-md hover:bg-opacity-95"
                  >
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEditOrDiscardDraft}
                    className="rounded border border-white/10 bg-transparent px-6 py-3 text-xs font-black uppercase text-gray-400 hover:bg-white/5"
                  >
                    {editingSlug ? 'Cancel Edit' : 'Discard Draft'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Manage Products Sub Tab */}
          {activeSubTab === 'manage-products' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <h2 className="font-display text-sm font-bold uppercase text-white tracking-wider flex items-center space-x-1.5">
                  <Package className="h-4 w-4 text-brand-green" />
                  <span>Manage Catalog Modifications</span>
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleMigrateMedia}
                    disabled={migratingMedia}
                    title="Moves images saved inside the database into cloud storage, so pages load faster"
                    className="rounded bg-white/5 border border-white/10 px-3 py-1.5 text-xs text-gray-400 hover:text-white transition-all uppercase font-bold disabled:opacity-50"
                  >
                    {migratingMedia ? 'Moving images...' : 'Move Images to Storage'}
                  </button>
                  <button
                    onClick={fetchManageProducts}
                    className="rounded bg-white/5 border border-white/10 px-3 py-1.5 text-xs text-gray-400 hover:text-white transition-all uppercase font-bold"
                  >
                    Refresh Catalog
                  </button>
                </div>
              </div>

              {manageLoading ? (
                <div className="text-center py-12 text-xs text-gray-500 uppercase tracking-widest animate-pulse">
                  Querying database...
                </div>
              ) : manageProductsList.length > 0 ? (
                <div className="overflow-x-auto rounded-lg border border-white/5 bg-brand-card/45 text-xs">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-white/5 bg-black/40 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        <th className="p-4">Asset Title</th>
                        <th className="p-4">Category</th>
                        <th className="p-4">Game Segment</th>
                        <th className="p-4">Price</th>
                        <th className="p-4">Sale Price</th>
                        <th className="p-4">Highlight</th>
                        <th className="p-4">Visible</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-gray-300">
                      {manageProductsList.map((p) => (
                        <tr key={p.id} className="hover:bg-white/5">
                          <td className="p-4">
                            <div className="flex items-center space-x-2">
                              <p className="font-bold text-white">{p.title}</p>
                              {p.model3dUrl && (
                                <span className="bg-brand-green/20 text-brand-green text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded border border-brand-green/30 tracking-wider">
                                  3D
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-gray-500 mt-0.5 font-mono">{p.slug}</p>
                          </td>
                          <td className="p-4 uppercase font-bold text-gray-400 text-[10px]">
                            {p.category?.name || 'Unassigned'}
                          </td>
                          <td className="p-4 font-bold text-[10px]">
                            <span className={`px-1.5 py-0.5 rounded ${
                              p.game === '3D_MODEL'
                                ? 'bg-brand-orange/15 text-brand-orange border border-brand-orange/20'
                                : 'bg-brand-green/15 text-brand-green border border-brand-green/20'
                            }`}>
                              {p.game === '3D_MODEL' ? '3D Model' : 'GTA Mod'}
                            </span>
                          </td>
                          <td className="p-4 font-mono text-white">
                            {p.isFree ? (
                              <span className="font-bold text-gray-500">FREE</span>
                            ) : (
                              <span>${p.price.toFixed(2)}</span>
                            )}
                          </td>
                          <td className="p-4 font-mono">
                            {p.isFree ? (
                              <span className="text-gray-500">—</span>
                            ) : p.salePrice ? (
                              <span className="text-brand-green font-bold">${p.salePrice.toFixed(2)}</span>
                            ) : (
                              <span className="text-gray-500">—</span>
                            )}
                          </td>
                          <td className="p-4">
                            {(() => {
                              const saved = highlightOf(p);
                              const current = highlightDraft[p.slug] ?? saved;
                              const changed = current !== saved;
                              return (
                                <div className="flex items-center gap-1.5">
                                  <select
                                    aria-label={`Highlight for ${p.title}`}
                                    value={current}
                                    onChange={(e) => setHighlightDraft(d => ({ ...d, [p.slug]: e.target.value }))}
                                    className={`rounded bg-black/60 border px-2 py-1 text-[11px] font-bold focus:outline-none ${
                                      changed ? 'border-brand-green text-white' : saved === 'standard' ? 'border-white/10 text-gray-400' : 'border-brand-orange/40 text-brand-orange'
                                    }`}
                                  >
                                    <option value="standard">Standard</option>
                                    <option value="featured">Featured</option>
                                    <option value="trending">Trending</option>
                                    <option value="both">Featured + Trending</option>
                                  </select>
                                  {changed ? (
                                    <button
                                      type="button"
                                      onClick={() => handleSaveHighlight(p.slug)}
                                      disabled={highlightSaving === p.slug}
                                      aria-label={`Save highlight for ${p.title}`}
                                      title="Save"
                                      className="rounded bg-brand-green px-2 py-1 text-[11px] font-black text-black hover:brightness-110 disabled:opacity-50"
                                    >
                                      {highlightSaving === p.slug ? '…' : '✓'}
                                    </button>
                                  ) : highlightSaved === p.slug ? (
                                    <span className="text-[10px] font-bold text-brand-green">Saved</span>
                                  ) : null}
                                </div>
                              );
                            })()}
                          </td>
                          <td className="p-4">
                            <button
                              onClick={() => handleToggleVisibility(p.slug, p.isVisible)}
                              className={`rounded px-2.5 py-1 text-[10px] font-bold uppercase transition-all duration-200 ${
                                p.isVisible
                                  ? 'bg-brand-green/15 border border-brand-green/30 text-brand-green hover:bg-brand-green hover:text-black hover:scale-105 hover:shadow-md hover:shadow-brand-green/20'
                                  : 'bg-red-500/10 border border-red-500/25 text-red-400 hover:bg-red-500 hover:text-white hover:scale-105 hover:shadow-md hover:shadow-red-500/20'
                              }`}
                            >
                              {p.isVisible ? 'Visible' : 'Hidden'}
                            </button>
                          </td>
                          <td className="p-4 text-right flex items-center justify-end space-x-2">
                            <button
                              onClick={() => handleStartEditProduct(p)}
                              className="rounded bg-brand-green/10 border border-brand-green/20 px-3 py-1.5 text-[10px] font-bold uppercase text-brand-green hover:bg-brand-green hover:text-black hover:border-transparent hover:scale-105 hover:shadow-md hover:shadow-brand-green/20 transition-all duration-200"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(p.slug)}
                              className="rounded bg-red-500/10 border border-red-500/20 px-3 py-1.5 text-[10px] font-bold uppercase text-red-400 hover:bg-red-600 hover:text-white hover:border-transparent hover:scale-105 hover:shadow-md hover:shadow-red-500/20 transition-all duration-200"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic py-8 text-center bg-brand-card/25 rounded border border-white/5">
                  No products registered in the database yet.
                </p>
              )}
            </div>
          )}

          {/* Chat Console Sub Tab */}
          {activeSubTab === 'chat-console' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-[500px]">
              {/* Sidebar: Conversation List */}
              <div className="rounded-lg bg-brand-card border border-white/5 p-4 flex flex-col h-full overflow-hidden">
                <h3 className="font-display text-xs font-bold uppercase text-white tracking-widest border-b border-white/5 pb-3 flex items-center space-x-1.5">
                  <MessageSquare className="h-4 w-4 text-brand-green" />
                  <span>Client Conversations</span>
                </h3>
                
                <div className="flex-grow overflow-y-auto mt-4 space-y-2 scrollbar-thin scrollbar-thumb-white/5">
                  {chatListLoading ? (
                    <div className="text-center py-8 text-xs text-gray-500 uppercase tracking-widest animate-pulse">
                      Syncing messages...
                    </div>
                  ) : conversations.length > 0 ? (
                    conversations.map((c) => (
                      <button
                        key={c.userId}
                        onClick={() => setSelectedUserId(c.userId)}
                        className={`w-full rounded p-3 text-left transition-all border text-xs flex flex-col space-y-1.5 ${
                          selectedUserId === c.userId
                            ? 'bg-brand-green/10 border-brand-green/30 text-white'
                            : 'bg-black/25 border-white/5 text-gray-300 hover:bg-white/5'
                        }`}
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-bold uppercase truncate max-w-[120px]">{c.fullName}</span>
                          <span className="text-[9px] text-gray-500">
                            {new Date(c.lastMessageTime).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-[10px] text-gray-400 truncate leading-relaxed italic">
                          {c.isAdminSender ? 'You: ' : ''}{c.lastMessage}
                        </p>
                      </button>
                    ))
                  ) : (
                    <p className="text-xs text-gray-500 italic py-8 text-center">No active chats in the database.</p>
                  )}
                </div>
              </div>

              {/* Main Panel: Conversation Window */}
              <div className="md:col-span-2 rounded-lg bg-brand-card border border-white/5 flex flex-col h-full overflow-hidden">
                {selectedUserId ? (
                  <>
                    {/* Active Chat Header */}
                    {(() => {
                      const activeConv = conversations.find(c => c.userId === selectedUserId);
                      return (
                        <div className="bg-black/45 px-6 py-3.5 border-b border-white/5 flex justify-between items-center">
                          <div>
                            <h3 className="font-display font-bold text-white text-xs uppercase">
                              {activeConv?.fullName || 'Client Thread'}
                            </h3>
                            <p className="text-[10px] text-gray-500 mt-0.5">{activeConv?.email}</p>
                          </div>
                          <span className="text-[9px] text-brand-green font-bold uppercase tracking-wider">Connected</span>
                        </div>
                      );
                    })()}

                    {/* Chat Messages Log */}
                    <div className="flex-grow overflow-y-auto p-6 space-y-4 scrollbar-thin scrollbar-thumb-white/5 scrollbar-track-transparent">
                      {chatMessages.length > 0 ? (
                        chatMessages.map((msg) => (
                          <div
                            key={msg.id}
                            className={`flex flex-col ${msg.isAdmin ? 'items-end' : 'items-start'}`}
                          >
                            <div
                              className={`max-w-[75%] rounded px-3.5 py-2 text-xs leading-relaxed ${
                                msg.isAdmin
                                  ? 'bg-brand-green text-black font-medium'
                                  : 'bg-white/5 text-gray-300 border border-white/5'
                              }`}
                            >
                              {msg.message}
                            </div>
                            <span className="text-[8px] text-gray-600 mt-1 px-1">
                              {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-gray-500 italic py-12 text-center">No messages logged in this thread.</p>
                      )}
                    </div>

                    {/* Chat Input Footer */}
                    <form onSubmit={handleSendReply} className="p-4 bg-black/25 border-t border-white/5 flex gap-3">
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Type reply to client..."
                        className="flex-grow rounded bg-black/60 border border-white/10 px-4 py-2.5 text-xs text-white focus:border-brand-green focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!replyText.trim()}
                        className="rounded bg-brand-green px-5 text-black hover:bg-opacity-95 disabled:opacity-50 transition-colors flex items-center justify-center font-bold text-xs uppercase cursor-pointer space-x-1.5"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Send</span>
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="flex-grow flex flex-col items-center justify-center text-center p-6 space-y-2">
                    <MessageSquare className="h-10 w-10 text-gray-600 animate-bounce" />
                    <h3 className="font-display font-bold text-gray-500 uppercase text-xs tracking-wider">No Selected Thread</h3>
                    <p className="text-[10px] text-gray-500 max-w-[240px] leading-relaxed">
                      Select a customer conversation from the list to read history and send immediate responses.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Modals for Rejection & TxID editing */}
      {denyingOrderId && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-lg border border-white/10 bg-brand-card p-6 space-y-4">
            <h3 className="font-display text-sm font-bold uppercase text-white tracking-wider">Deny / Reject Order</h3>
            <p className="text-xs text-gray-400">Specify the rejection reason. The customer will see this message in their dashboard.</p>
            
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Your transaction ID is invalid. Please contact support."
              className="w-full rounded bg-black/60 border border-white/10 p-3 text-xs text-white focus:border-brand-orange focus:outline-none min-h-[80px]"
            />

            <div className="flex justify-end space-x-3 pt-2">
              <button
                onClick={() => setDenyingOrderId(null)}
                className="rounded border border-white/10 px-4 py-2 text-xs font-bold uppercase text-gray-400 hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDenyOrder(denyingOrderId, rejectionReason)}
                className="rounded bg-brand-orange px-4 py-2 text-xs font-bold uppercase text-black hover:bg-opacity-95"
              >
                Confirm Deny
              </button>
            </div>
          </div>
        </div>
      )}

      {editingOrderId && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-lg border border-white/10 bg-brand-card p-6 space-y-4">
            <h3 className="font-display text-sm font-bold uppercase text-white tracking-wider">Edit Transaction ID</h3>
            <p className="text-xs text-gray-400">Enter the corrected Transaction Reference (UTR/TxID) for this manual payment.</p>
            
            <input
              type="text"
              value={editingTxId}
              onChange={(e) => setEditingTxId(e.target.value)}
              placeholder="Enter new transaction ID"
              className="w-full rounded bg-black/60 border border-white/10 px-3 py-2 text-xs text-white focus:border-brand-green focus:outline-none"
            />

            <div className="flex justify-end space-x-3 pt-2">
              <button
                onClick={() => setEditingOrderId(null)}
                className="rounded border border-white/10 px-4 py-2 text-xs font-bold uppercase text-gray-400 hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                onClick={() => handleUpdateOrderTxId(editingOrderId, editingTxId)}
                className="rounded bg-brand-green px-4 py-2 text-xs font-bold uppercase text-black hover:bg-opacity-95"
              >
                Save Reference
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

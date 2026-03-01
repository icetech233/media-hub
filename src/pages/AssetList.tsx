import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Plus, 
  Search, 
  Filter, 
  LayoutGrid, 
  List, 
  Download, 
  ExternalLink, 
  Trash2, 
  MoreVertical,
  ImageIcon,
  PlayCircle,
  Copy,
  Eye,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle 
} from '@/components/ui/dialog';
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle 
} from '@/components/ui/alert-dialog';
import { assetsApi, categoriesApi, tagsApi } from '@/db/api';
import { supabase } from '@/db/supabase';
import type { Asset, Category, Tag, AssetType } from '../types/types';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useLottie } from 'lottie-react';
import { Skeleton } from '@/components/ui/skeleton';

export default function AssetList() {
  const { type } = useParams<{ type?: string }>();
  const [searchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const navigate = useNavigate();
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';

  const [assets, setAssets] = useState<Asset[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(q);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState('newest');
  const [previewAsset, setPreviewAsset] = useState<Asset | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (q) setSearchQuery(q);
  }, [q]);

  useEffect(() => {
    fetchData();
  }, [type, selectedCategory, searchQuery, sortBy]);

  useEffect(() => {
    fetchCategories();
    fetchTags();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const assetType: AssetType | undefined = type === 'png' ? 'png' : type === 'lottie' ? 'lottie' : undefined;
      
      const { data } = await assetsApi.list({
        type: assetType,
        categoryId: selectedCategory === 'all' ? undefined : selectedCategory,
        search: searchQuery || undefined,
        limit: 100,
      });

      let filtered = data;

      // 前端标签过滤
      if (selectedTags.length > 0) {
        filtered = filtered.filter(asset => 
          selectedTags.every(tag => asset.tags?.some(t => t.name === tag))
        );
      }

      // 排序
      if (sortBy === 'newest') {
        filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      } else if (sortBy === 'oldest') {
        filtered.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
      } else if (sortBy === 'size-desc') {
        filtered.sort((a, b) => (b.size || 0) - (a.size || 0));
      } else if (sortBy === 'size-asc') {
        filtered.sort((a, b) => (a.size || 0) - (b.size || 0));
      }

      setAssets(filtered);
    } catch (error: any) {
      toast.error('加载素材失败: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const data = await categoriesApi.list();
      setCategories(data);
    } catch (error) {
      console.error('加载分类失败:', error);
    }
  };

  const fetchTags = async () => {
    try {
      const data = await tagsApi.list();
      setTags(data);
    } catch (error) {
      console.error('加载标签失败:', error);
    }
  };

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    toast.success('链接已复制到剪贴板');
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await assetsApi.delete(deleteId);
      toast.success('素材已删除');
      setDeleteId(null);
      fetchData();
    } catch (error: any) {
      toast.error('删除失败: ' + error.message);
    }
  };

  const toggleTag = (tagName: string) => {
    setSelectedTags(prev => 
      prev.includes(tagName) 
        ? prev.filter(t => t !== tagName) 
        : [...prev, tagName]
    );
  };

  const getTitle = () => {
    if (type === 'png') return 'PNG 图片';
    if (type === 'lottie') return 'Lottie 动画';
    return '全部素材';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{getTitle()}</h1>
          <p className="text-muted-foreground mt-1">
            {type === 'png' && '管理和预览您的所有 PNG 图片素材。'}
            {type === 'lottie' && '管理和预览您的所有 Lottie 动画素材。'}
            {!type && '管理和预览您的所有 PNG 图片和 Lottie 动画。'}
          </p>
        </div>
        {isAdmin && (
          <Button onClick={() => navigate('/assets/upload')}>
            <Plus className="h-4 w-4 mr-2" /> 上传素材
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="搜索素材名称、标签..." 
              className="pl-10 h-11 bg-card/50"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
        <div>
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="h-11">
              <SelectValue placeholder="选择分类" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部分类</SelectItem>
              {categories.map(cat => (
                <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="h-11">
              <SelectValue placeholder="排序方式" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">最新上传</SelectItem>
              <SelectItem value="oldest">最早上传</SelectItem>
              <SelectItem value="size-desc">文件从大到小</SelectItem>
              <SelectItem value="size-asc">文件从小到大</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* 标签筛选 */}
      {tags.length > 0 && (
        <div className="flex gap-2 flex-wrap items-center">
          <span className="text-sm text-muted-foreground">标签:</span>
          {tags.slice(0, 15).map(tag => (
            <Badge 
              key={tag.id} 
              variant={selectedTags.includes(tag.name) ? 'default' : 'outline'}
              className="cursor-pointer hover:bg-primary/80 transition-colors"
              onClick={() => toggleTag(tag.name)}
            >
              {tag.name}
            </Badge>
          ))}
          {selectedTags.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setSelectedTags([])}>
              <X className="h-3 w-3 mr-1" /> 清除筛选
            </Button>
          )}
        </div>
      )}

      {/* Asset Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {[...Array(10)].map((_, i) => (
            <Card key={i} className="overflow-hidden border-none shadow-sm">
              <Skeleton className="aspect-square bg-muted" />
              <CardContent className="p-3">
                <Skeleton className="h-4 w-full bg-muted" />
                <Skeleton className="h-3 w-2/3 mt-2 bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : assets.length === 0 ? (
        <div className="text-center py-16">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-muted mb-4">
            <ImageIcon className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold mb-2">暂无素材</h3>
          <p className="text-muted-foreground mb-4">
            {isAdmin ? '点击上方按钮开始上传您的第一个素材' : '管理员尚未上传任何素材'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {assets.map((asset) => (
            <Card key={asset.id} className="group overflow-hidden border-none shadow-sm hover:shadow-xl transition-all duration-300 bg-card/50 backdrop-blur-sm">
              <div className="aspect-square relative overflow-hidden bg-muted/30 cursor-pointer" onClick={() => setPreviewAsset(asset)}>
                {asset.type === 'png' ? (
                  <img 
                    src={asset.url} 
                    alt={asset.name} 
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-4 text-primary">
                    <LottiePreview url={asset.url} />
                  </div>
                )}
                <div className="absolute top-2 left-2">
                  <Badge variant="secondary" className="bg-background/80 backdrop-blur-sm">
                    {asset.type.toUpperCase()}
                  </Badge>
                </div>
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <Button size="sm" variant="secondary" className="h-8" onClick={(e) => { e.stopPropagation(); setPreviewAsset(asset); }}>
                    <Eye className="h-3 w-3 mr-1" /> 预览
                  </Button>
                  <Button size="sm" variant="secondary" className="h-8" onClick={(e) => { e.stopPropagation(); handleCopyUrl(asset.url); }}>
                    <Copy className="h-3 w-3" />
                  </Button>
                </div>
              </div>
              <CardContent className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium truncate flex-1" title={asset.name}>
                    {asset.name}
                  </p>
                  {isAdmin && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => window.open(asset.url, '_blank')}>
                          <ExternalLink className="h-4 w-4 mr-2" /> 新窗口打开
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleCopyUrl(asset.url)}>
                          <Copy className="h-4 w-4 mr-2" /> 复制链接
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive" onClick={() => setDeleteId(asset.id)}>
                          <Trash2 className="h-4 w-4 mr-2" /> 删除
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
                <div className="flex gap-1 mt-2 flex-wrap">
                  {asset.tags?.slice(0, 3).map(tag => (
                    <Badge key={tag.id} variant="outline" className="text-[10px] h-4 px-1">
                      {tag.name}
                    </Badge>
                  ))}
                </div>
              </CardContent>
              <CardFooter className="px-3 py-2 border-t text-[10px] text-muted-foreground flex justify-between">
                <span>
                  {asset.metadata.width && asset.metadata.height 
                    ? `${asset.metadata.width}x${asset.metadata.height}` 
                    : '-'}
                </span>
                <span>{asset.size ? `${(asset.size / 1024).toFixed(1)} KB` : '-'}</span>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Preview Dialog */}
      <Dialog open={!!previewAsset} onOpenChange={() => setPreviewAsset(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>{previewAsset?.name}</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => previewAsset && handleCopyUrl(previewAsset.url)}>
                  <Copy className="h-4 w-4 mr-2" /> 复制链接
                </Button>
                <Button size="sm" variant="outline" onClick={() => previewAsset && window.open(previewAsset.url, '_blank')}>
                  <ExternalLink className="h-4 w-4 mr-2" /> 新窗口
                </Button>
              </div>
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {previewAsset?.type === 'png' ? (
              <div className="bg-muted/30 rounded-lg p-4 flex items-center justify-center">
                <img src={previewAsset.url} alt={previewAsset.name} className="max-w-full max-h-[60vh] object-contain" />
              </div>
            ) : previewAsset?.type === 'lottie' ? (
              <div className="bg-muted/30 rounded-lg p-8 flex items-center justify-center text-primary">
                <div className="w-full max-w-md">
                  <LottiePreview url={previewAsset.url} autoplay loop />
                </div>
              </div>
            ) : null}
            
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">类型:</span>
                <span className="ml-2 font-medium">{previewAsset?.type.toUpperCase()}</span>
              </div>
              <div>
                <span className="text-muted-foreground">大小:</span>
                <span className="ml-2 font-medium">{previewAsset?.size ? `${(previewAsset.size / 1024).toFixed(2)} KB` : '-'}</span>
              </div>
              <div>
                <span className="text-muted-foreground">尺寸:</span>
                <span className="ml-2 font-medium">
                  {previewAsset?.metadata.width && previewAsset?.metadata.height 
                    ? `${previewAsset.metadata.width} x ${previewAsset.metadata.height}` 
                    : '-'}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">分类:</span>
                <span className="ml-2 font-medium">{previewAsset?.category?.name || '未分类'}</span>
              </div>
              <div className="col-span-2">
                <span className="text-muted-foreground">标签:</span>
                <div className="flex gap-1 mt-1 flex-wrap">
                  {previewAsset?.tags?.map(tag => (
                    <Badge key={tag.id} variant="secondary">{tag.name}</Badge>
                  ))}
                  {(!previewAsset?.tags || previewAsset.tags.length === 0) && (
                    <span className="text-muted-foreground text-xs">无标签</span>
                  )}
                </div>
              </div>
              <div className="col-span-2">
                <span className="text-muted-foreground">线上地址:</span>
                <div className="mt-1 p-2 bg-muted rounded text-xs font-mono break-all">
                  {previewAsset?.url}
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确定要删除吗？</AlertDialogTitle>
            <AlertDialogDescription>
              此操作不可撤销。删除后素材将从平台永久移除。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              确定删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// Lottie Preview Component
function LottiePreview({ url, autoplay = true, loop = true }: { url: string; autoplay?: boolean; loop?: boolean }) {
  const [animationData, setAnimationData] = useState<any>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch(url)
      .then(res => res.json())
      .then(data => setAnimationData(data))
      .catch(() => setError(true));
  }, [url]);

  const { View } = useLottie({
    animationData: animationData,
    autoplay: autoplay,
    loop: loop,
  });

  if (error) {
    return (
      <div className="flex items-center justify-center text-muted-foreground">
        <PlayCircle className="h-12 w-12" />
      </div>
    );
  }

  if (!animationData) {
    return (
      <div className="flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-2 border-current border-t-transparent rounded-full" />
      </div>
    );
  }

  return <>{View}</>;
}

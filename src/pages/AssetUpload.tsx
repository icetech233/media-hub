import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Upload, 
  X, 
  FileJson, 
  Image as ImageIcon, 
  CheckCircle2, 
  Loader2, 
  AlertCircle,
  Tag as TagIcon
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { categoriesApi, assetsApi } from '@/db/api';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { Category, AssetType, AssetMetadata } from '../types/types';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';

interface UploadItem {
  file: File;
  name: string;
  type: AssetType;
  status: 'idle' | 'uploading' | 'success' | 'error';
  metadata: AssetMetadata;
  tags: string[];
}

export default function AssetUpload() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [files, setFiles] = useState<UploadItem[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const data = await categoriesApi.list();
      setCategories(data);
    } catch (error) {
      console.error('加载分类失败:', error);
    }
  };

  const processFile = async (file: File): Promise<UploadItem | null> => {
    const isPng = file.type === 'image/png' || file.name.endsWith('.png');
    const isLottie = file.type === 'application/json' || file.name.endsWith('.json');

    if (!isPng && !isLottie) {
      toast.error(`${file.name} 格式不正确，仅支持 PNG 和 JSON (Lottie)`);
      return null;
    }

    const type: AssetType = isPng ? 'png' : 'lottie';
    const metadata: AssetMetadata = { size: file.size };

    // 解析元数据
    if (isPng) {
      const img = new Image();
      const url = URL.createObjectURL(file);
      await new Promise((resolve) => {
        img.onload = () => {
          metadata.width = img.width;
          metadata.height = img.height;
          URL.revokeObjectURL(url);
          resolve(null);
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          resolve(null);
        };
        img.src = url;
      });
    } else if (isLottie) {
      try {
        const text = await file.text();
        const json = JSON.parse(text);
        metadata.lottie_version = json.v;
        metadata.width = json.w;
        metadata.height = json.h;
        metadata.layers = json.layers?.length || 0;
      } catch (e) {
        toast.error(`${file.name} 不是有效的 JSON 文件`);
        return null;
      }
    }

    return {
      file,
      name: file.name.split('.').slice(0, -1).join('.'),
      type,
      status: 'idle',
      metadata,
      tags: [],
    };
  };

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    const newFiles: UploadItem[] = [];
    for (const f of selectedFiles) {
      const processed = await processFile(f);
      if (processed) newFiles.push(processed);
    }

    setFiles((prev) => [...prev, ...newFiles]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      toast.error('请先选择要上传的文件');
      return;
    }
    if (!selectedCategory) {
      toast.error('请选择所属分类');
      return;
    }

    setLoading(true);
    let successCount = 0;

    for (let i = 0; i < files.length; i++) {
      const item = files[i];
      if (item.status === 'success') continue;

      try {
        setFiles(prev => prev.map((f, idx) => idx === i ? { ...f, status: 'uploading' } : f));
        
        // 1. 上传到存储
        const ext = item.type === 'png' ? 'png' : 'json';
        const fileName = `${crypto.randomUUID()}.${ext}`;
        const filePath = `uploads/${fileName}`;

        const { error: storageError } = await supabase.storage
          .from('assets')
          .upload(filePath, item.file);

        if (storageError) throw storageError;

        const { data: { publicUrl } } = supabase.storage
          .from('assets')
          .getPublicUrl(filePath);

        // 2. 插入数据库
        await assetsApi.create({
          name: item.name,
          type: item.type,
          url: publicUrl,
          size: item.file.size,
          metadata: item.metadata,
          category_id: selectedCategory,
          uploader_id: user?.id || null,
        }, item.tags);

        setFiles(prev => prev.map((f, idx) => idx === i ? { ...f, status: 'success' } : f));
        successCount++;
      } catch (error: any) {
        console.error('上传失败:', error);
        setFiles(prev => prev.map((f, idx) => idx === i ? { ...f, status: 'error' } : f));
        toast.error(`${item.name} 上传失败: ${error.message}`);
      }
    }

    setLoading(false);
    if (successCount > 0) {
      toast.success(`成功上传 ${successCount} 个素材`);
      if (successCount === files.length) {
        setTimeout(() => navigate('/assets'), 1500);
      }
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const updateFileName = (index: number, name: string) => {
    setFiles((prev) => prev.map((f, i) => i === index ? { ...f, name } : f));
  };

  const handleTagInput = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const val = (e.target as HTMLInputElement).value.trim();
      if (val) {
        setFiles((prev) => prev.map((f, i) => {
          if (i === index && !f.tags.includes(val)) {
            return { ...f, tags: [...f.tags, val] };
          }
          return f;
        }));
        (e.target as HTMLInputElement).value = '';
      }
    }
  };

  const removeTag = (fileIndex: number, tagIndex: number) => {
    setFiles((prev) => prev.map((f, i) => {
      if (i === fileIndex) {
        return { ...f, tags: f.tags.filter((_, ti) => ti !== tagIndex) };
      }
      return f;
    }));
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">上传素材</h1>
        <p className="text-muted-foreground mt-1">
          将您的 PNG 图片或 Lottie JSON 动画上传到平台，自动提取尺寸和元数据。
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          <Card 
            className="border-dashed border-2 hover:border-primary/50 transition-colors cursor-pointer group bg-accent/20"
            onClick={() => fileInputRef.current?.click()}
          >
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <div className="h-12 w-12 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Upload className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-medium">点击或拖拽上传文件</h3>
              <p className="text-sm text-muted-foreground mt-1">
                支持 .png 和 .json 格式，单个文件不超过 5MB
              </p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".png,.json"
                className="hidden"
                onChange={onFileChange}
              />
            </CardContent>
          </Card>

          {files.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-semibold flex items-center gap-2">
                待上传文件 ({files.length})
              </h3>
              <div className="space-y-3">
                {files.map((item, index) => (
                  <div key={index} className="bg-card border rounded-lg p-4 flex gap-4 animate-in slide-in-from-top-2 duration-300">
                    <div className="h-16 w-16 bg-muted rounded flex items-center justify-center shrink-0">
                      {item.type === 'png' ? (
                        <ImageIcon className="h-8 w-8 text-blue-500" />
                      ) : (
                        <FileJson className="h-8 w-8 text-orange-500" />
                      )}
                    </div>
                    <div className="flex-1 space-y-2 overflow-hidden">
                      <div className="flex items-center justify-between">
                        <Input
                          value={item.name}
                          onChange={(e) => updateFileName(index, e.target.value)}
                          className="h-8 font-medium bg-transparent border-none p-0 focus-visible:ring-0 shadow-none hover:bg-muted/50 px-2 rounded -ml-2"
                        />
                        <div className="flex items-center gap-2">
                          {item.status === 'uploading' && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
                          {item.status === 'success' && <CheckCircle2 className="h-4 w-4 text-green-500" />}
                          {item.status === 'error' && <AlertCircle className="h-4 w-4 text-destructive" />}
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6" 
                            onClick={() => removeFile(index)}
                            disabled={loading || item.status === 'success'}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span>{item.type.toUpperCase()}</span>
                        <span>{(item.file.size / 1024).toFixed(1)} KB</span>
                        {item.metadata.width && (
                          <span>{item.metadata.width}x{item.metadata.height}</span>
                        )}
                        {item.metadata.lottie_version && (
                          <span>V{item.metadata.lottie_version}</span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <TagIcon className="h-3 w-3 text-muted-foreground" />
                        <div className="flex gap-1 flex-wrap items-center">
                          {item.tags.map((tag, ti) => (
                            <Badge key={ti} variant="secondary" className="text-[10px] h-5 px-1.5 flex items-center gap-1">
                              {tag}
                              <X className="h-2 w-2 cursor-pointer" onClick={() => removeTag(index, ti)} />
                            </Badge>
                          ))}
                          <input
                            placeholder="回车添加标签"
                            className="text-[10px] bg-transparent outline-none w-20 border-none p-0 focus:ring-0"
                            onKeyDown={(e) => handleTagInput(index, e)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">上传设置</CardTitle>
              <CardDescription>配置素材的存储信息</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>选择分类</Label>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="选择所属分类" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                    {categories.length === 0 && (
                      <div className="p-2 text-xs text-muted-foreground text-center">
                        暂无分类，请先去创建
                      </div>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="pt-4">
                <Button 
                  className="w-full" 
                  disabled={loading || files.length === 0 || !selectedCategory}
                  onClick={handleUpload}
                >
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  确认上传
                </Button>
                <p className="text-[10px] text-muted-foreground text-center mt-3">
                  上传即代表您同意本平台的素材管理协议
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-muted/30 border-none">
            <CardContent className="p-4 space-y-3">
              <h4 className="text-sm font-semibold">上传须知</h4>
              <ul className="text-xs text-muted-foreground space-y-2 list-disc pl-4">
                <li>PNG 建议使用 72DPI 透明背景</li>
                <li>JSON 必须为有效的 Lottie 导出的动画文件</li>
                <li>一次最多上传 20 个素材</li>
                <li>系统会自动检测重复文件 (MD5)</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

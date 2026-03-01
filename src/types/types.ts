export type UserRole = 'user' | 'admin';

export interface Profile {
  id: string;
  email: string | null;
  role: UserRole;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  code: string;
  description: string | null;
  sort_order: number;
  created_at: string;
  asset_count?: number; // 冗余字段或聚合查询得到
}

export type AssetType = 'png' | 'lottie';

export interface AssetMetadata {
  width?: number;
  height?: number;
  size?: number;
  lottie_version?: string;
  layers?: number;
  [key: string]: any;
}

export interface Asset {
  id: string;
  name: string;
  type: AssetType;
  url: string;
  size: number | null;
  metadata: AssetMetadata;
  category_id: string | null;
  uploader_id: string | null;
  created_at: string;
  category?: Category;
  tags?: Tag[];
}

export interface Tag {
  id: string;
  name: string;
  created_at: string;
}

export interface AssetTag {
  asset_id: string;
  tag_id: string;
}

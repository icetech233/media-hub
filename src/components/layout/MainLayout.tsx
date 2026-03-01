import React, { useState } from 'react';
import { useNavigate, useLocation, Link, Outlet } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Image as ImageIcon, 
  PlayCircle, 
  Tag as TagIcon, 
  Settings, 
  Menu, 
  X, 
  LogOut, 
  Plus,
  Search,
  ChevronRight,
  User,
  Layers
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

const sidebarItems = [
  { name: '全部素材', icon: LayoutDashboard, path: '/assets' },
  { name: 'PNG 图片', icon: ImageIcon, path: '/assets/png' },
  { name: 'Lottie 动画', icon: PlayCircle, path: '/assets/lottie' },
  { name: '分类管理', icon: Layers, path: '/categories', adminOnly: true },
];

export function MainLayout() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isAdmin = profile?.role === 'admin';

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const NavItem = ({ item }: { item: typeof sidebarItems[0] }) => {
    if (item.adminOnly && !isAdmin) return null;

    const isActive = location.pathname === item.path;

    return (
      <Link
        to={item.path}
        className={cn(
          "flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-sm font-medium",
          isActive 
            ? "bg-primary text-primary-foreground shadow-sm" 
            : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        )}
      >
        <item.icon className="h-4 w-4 shrink-0" />
        <span className="truncate">{item.name}</span>
      </Link>
    );
  };

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const q = (e.target as HTMLInputElement).value.trim();
      navigate(`/assets?q=${encodeURIComponent(q)}`);
    }
  };

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r bg-card/50 backdrop-blur-sm">
        <div className="p-6">
          <Link to="/" className="flex items-center gap-2 font-bold text-xl tracking-tight">
            <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center text-primary-foreground">
              M
            </div>
            <span className="gradient-text">MediaHub</span>
          </Link>
        </div>
        
        <ScrollArea className="flex-1 px-4 pb-4">
          <div className="space-y-1">
            <div className="px-2 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground/60">
              主菜单
            </div>
            {sidebarItems.map((item) => (
              <NavItem key={item.path} item={item} />
            ))}
          </div>

          <div className="mt-8 space-y-1">
            <div className="px-2 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground/60">
              设置
            </div>
            <Link
              to="/settings"
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-sm font-medium",
                location.pathname === '/settings' 
                  ? "bg-primary text-primary-foreground shadow-sm" 
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <Settings className="h-4 w-4" />
              个人设置
            </Link>
          </div>
        </ScrollArea>

        <div className="p-4 border-t">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="w-full justify-start gap-2 px-2 hover:bg-accent">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={`https://avatar.vercel.sh/${user.email}`} />
                    <AvatarFallback>{user.email?.charAt(0).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col items-start overflow-hidden">
                    <span className="text-sm font-medium truncate w-full">
                      {user.email?.split('@')[0]}
                    </span>
                    <span className="text-xs text-muted-foreground capitalize">
                      {(profile?.role as React.ReactNode) || 'User'}
                    </span>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>我的账户</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/settings')}>
                  <User className="mr-2 h-4 w-4" /> 个人资料
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut} className="text-destructive">
                  <LogOut className="mr-2 h-4 w-4" /> 退出登录
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button onClick={() => navigate('/login')} className="w-full">登录</Button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        <header className="h-16 border-b flex items-center justify-between px-4 md:px-8 bg-background/80 backdrop-blur-sm sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-0">
                <div className="p-6 border-b">
                  <Link to="/" className="flex items-center gap-2 font-bold text-xl" onClick={() => setIsMobileMenuOpen(false)}>
                    <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center text-primary-foreground">
                      M
                    </div>
                    <span>MediaHub</span>
                  </Link>
                </div>
                <div className="p-4 space-y-1">
                  {sidebarItems.map((item) => (
                    <NavItem key={item.path} item={item} />
                  ))}
                </div>
              </SheetContent>
            </Sheet>

            <div className="relative hidden sm:block w-64 md:w-96">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <input
                type="search"
                placeholder="搜索全站素材..."
                className="w-full bg-accent/50 rounded-full py-2 pl-9 pr-4 text-sm focus:outline-none focus:ring-1 focus:ring-primary transition-all"
                onKeyDown={handleSearch}
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isAdmin && (
              <Button onClick={() => navigate('/assets/upload')} className="hidden sm:flex gap-2">
                <Plus className="h-4 w-4" /> 上传素材
              </Button>
            )}
            <Button variant="ghost" size="icon" className="sm:hidden" onClick={() => navigate('/assets')}>
              <Search className="h-5 w-5" />
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

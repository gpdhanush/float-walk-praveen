import { useState, useEffect } from 'react';
import { useSettingsStore } from '@/stores/settingsStore';
import { useAuthStore } from '@/stores/authStore';
import { userService } from '@/services/userService';
import { uploadService } from '@/services/uploadService';
import { t } from '@/lib/i18n';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '../components/ui/sonner';
import { Eye, EyeOff, Store, Lock, Upload, Save, ShieldCheck } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ImageCropDialog } from '@/components/shared/ImageCropDialog';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageTitle } from '@/components/shared/PageTitle';
import { validateImageFile } from '@/lib/imageUtils';
import { getLogoUrl } from '@/lib/utils/logoUtils';

export default function SettingsNew() {
  const settings = useSettingsStore();
  const { user } = useAuthStore();
  
  // Store Settings Form
  const [storeForm, setStoreForm] = useState({
    storeName: settings.storeName,
    address: settings.address,
    mobile: settings.mobile,
    officeMobile: settings.officePhone,
    ownerName: settings.ownerName,
    gstPercent: settings.gstPercent,
    gstNumber: settings.gstNumber,
    logoUrl: settings.logoUrl,
  });
  
  const [logoError, setLogoError] = useState(false);
  const [removeLogoOpen, setRemoveLogoOpen] = useState(false);

  // Password Change Form
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [isSaving, setIsSaving] = useState(false);
  const [storeErrors, setStoreErrors] = useState<Record<string, string>>({});
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [showPasswords, setShowPasswords] = useState({ current: false, next: false, confirm: false });
  
  // Image crop states
  const [showCropDialog, setShowCropDialog] = useState(false);
  const [tempImageSrc, setTempImageSrc] = useState<string>('');
  const [tempImageBlob, setTempImageBlob] = useState<Blob | null>(null);

  // Update form when settings change
  useEffect(() => {
    setStoreForm({
      storeName: settings.storeName,
      address: settings.address,
      mobile: settings.mobile,
      officeMobile: settings.officePhone,
      ownerName: settings.ownerName,
      gstPercent: settings.gstPercent,
      gstNumber: settings.gstNumber,
      logoUrl: settings.logoUrl,
    });
  }, [settings]);

  const handleSaveStore = async () => {
    const nextErrors: Record<string, string> = {};
    if (!storeForm.storeName.trim()) nextErrors.storeName = 'Store name is required';
    if (!storeForm.ownerName.trim()) nextErrors.ownerName = 'Owner name is required';
    if (!storeForm.address.trim()) nextErrors.address = 'Address is required';
    if (!/^\d{10}$/.test(storeForm.mobile)) nextErrors.mobile = 'Enter a valid 10-digit mobile number';
    if (storeForm.officeMobile && !/^\d{10}$/.test(storeForm.officeMobile)) nextErrors.officeMobile = 'Enter a valid 10-digit mobile number';
    setStoreErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error('Please fix the highlighted fields');
      return;
    }

    setIsSaving(true);
    try {
      await settings.updateSettings({
        ...storeForm,
        officePhone: storeForm.officeMobile,
      });
      
      // Update auth store with new owner name
      if (user) {
        useAuthStore.setState({ 
          user: { 
            ...user, 
            name: storeForm.ownerName 
          } 
        });
      }
      
      toast.success('Store details saved successfully');
    } catch (error: any) {
      console.error('Failed to save store details:', error);
      toast.error(error?.message || 'Failed to save store details');
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePassword = async () => {
    const nextErrors: Record<string, string> = {};
    if (!passwordForm.currentPassword) nextErrors.currentPassword = 'Current password is required';
    if (!passwordForm.newPassword) nextErrors.newPassword = 'New password is required';
    else if (passwordForm.newPassword.length < 6) nextErrors.newPassword = 'Password must be at least 6 characters';
    if (!passwordForm.confirmPassword) nextErrors.confirmPassword = 'Please confirm your new password';
    else if (passwordForm.newPassword !== passwordForm.confirmPassword) nextErrors.confirmPassword = 'Passwords do not match';

    setPasswordErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsChangingPassword(true);
    try {
      await userService.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      
      toast.success('Password changed successfully');
      setIsPasswordDialogOpen(false);
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      setPasswordErrors({});
      setShowPasswords({ current: false, next: false, confirm: false });
    } catch (error: any) {
      console.error('Failed to change password:', error);
      toast.error(error?.message || 'Failed to change password');
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file
    const validation = validateImageFile(file);
    if (!validation.valid) {
      toast.error(validation.error || 'Invalid file');
      return;
    }

    // Read file and show crop dialog
    const reader = new FileReader();
    reader.onloadend = () => {
      setTempImageSrc(reader.result as string);
      setShowCropDialog(true);
    };
    reader.readAsDataURL(file);
    
    // Reset input
    e.target.value = '';
  };

  const handleCropComplete = async (croppedBlob: Blob) => {
    try {
      // Upload the cropped image to backend
      const uploadedUrl = await uploadService.uploadLogo(croppedBlob, 'logo.jpg');
      setLogoError(false);
      setStoreForm((current) => ({ ...current, logoUrl: uploadedUrl }));
      await settings.updateSettings({ logoUrl: uploadedUrl });
      toast.success('Logo uploaded successfully');
    } catch (error: any) {
      console.error('Failed to upload logo:', error);
      toast.error('Failed to upload logo');
    } finally {
      setShowCropDialog(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="space-y-2">
        <PageTitle>Settings</PageTitle>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Manage the store details shown on invoices, receipts, and customer documents.
        </p>
      </header>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.8fr)]">
        <Card className="overflow-hidden border-border/80 shadow-sm">
          <CardHeader className="border-b border-border/70 bg-muted/20 p-4 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Store className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <CardTitle className="text-lg">Store profile</CardTitle>
                <CardDescription className="mt-1">
                  Business identity and billing information.
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <form id="store-details-form" autoComplete="off" onSubmit={(event) => { event.preventDefault(); void handleSaveStore(); }}>
            <CardContent className="space-y-6 p-4 sm:p-6">
              <section className="space-y-4" aria-labelledby="business-profile-heading">
                <div>
                  <h2 id="business-profile-heading" className="text-sm font-semibold">Business profile</h2>
                  <p className="mt-1 text-xs text-muted-foreground">Basic information for your store.</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  <div className="space-y-2">
                    <Label className="font-medium">Store Name <span className="text-destructive">*</span></Label>
                    <Input
                      value={storeForm.storeName}
                      onChange={e => { setStoreForm({ ...storeForm, storeName: e.target.value }); setStoreErrors(errors => ({ ...errors, storeName: '' })); }}
                      placeholder="Enter store name"
                      aria-invalid={!!storeErrors.storeName}
                      className="bg-card"
                    />
                    {storeErrors.storeName && <p className="text-xs text-destructive">{storeErrors.storeName}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label className="font-medium">Owner Name <span className="text-destructive">*</span></Label>
                    <Input
                      value={storeForm.ownerName}
                      onChange={e => { setStoreForm({ ...storeForm, ownerName: e.target.value }); setStoreErrors(errors => ({ ...errors, ownerName: '' })); }}
                      placeholder="Enter owner name"
                      aria-invalid={!!storeErrors.ownerName}
                      className="bg-card"
                    />
                    {storeErrors.ownerName && <p className="text-xs text-destructive">{storeErrors.ownerName}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label className="font-medium">Account Email</Label>
                    <Input value={user?.email || ''} disabled className="bg-muted/50" />
                  </div>
                </div>
              </section>

              <section className="space-y-4 border-t border-border/70 pt-5" aria-labelledby="billing-details-heading">
                <div>
                  <h2 id="billing-details-heading" className="text-sm font-semibold">Contact & tax details</h2>
                  <p className="mt-1 text-xs text-muted-foreground">Used for billing and tax information.</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="space-y-2">
                    <Label className="font-medium">Mobile <span className="text-destructive">*</span></Label>
                    <Input
                      value={storeForm.mobile}
                      maxLength={10}
                      inputMode="numeric"
                      onChange={e => { const mobile = e.target.value.replace(/\D/g, '').slice(0, 10); setStoreForm({ ...storeForm, mobile }); setStoreErrors(errors => ({ ...errors, mobile: '' })); }}
                      placeholder="10-digit number"
                      aria-invalid={!!storeErrors.mobile}
                      className="bg-card"
                    />
                    {storeErrors.mobile && <p className="text-xs text-destructive">{storeErrors.mobile}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label className="font-medium">Office Mobile</Label>
                    <Input
                      value={storeForm.officeMobile}
                      maxLength={10}
                      inputMode="numeric"
                      onChange={e => { const officeMobile = e.target.value.replace(/\D/g, '').slice(0, 10); setStoreForm({ ...storeForm, officeMobile }); setStoreErrors(errors => ({ ...errors, officeMobile: '' })); }}
                      placeholder="Optional number"
                      aria-invalid={!!storeErrors.officeMobile}
                      className="bg-card"
                    />
                    {storeErrors.officeMobile && <p className="text-xs text-destructive">{storeErrors.officeMobile}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label className="font-medium">Default GST %</Label>
                    <Select
                      value={Number.isFinite(Number(storeForm.gstPercent)) ? String(Number(storeForm.gstPercent)) : ''}
                      onValueChange={(v) => setStoreForm({ ...storeForm, gstPercent: Number(v) })}
                    >
                      <SelectTrigger className="bg-card">
                        <SelectValue placeholder="Select GST %" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="5">5%</SelectItem>
                        <SelectItem value="12">12%</SelectItem>
                        <SelectItem value="18">18%</SelectItem>
                        <SelectItem value="28">28%</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="font-medium">GST Number</Label>
                    <Input
                      value={storeForm.gstNumber}
                      placeholder="Enter GST number"
                      onChange={e => setStoreForm({ ...storeForm, gstNumber: e.target.value })}
                      className="bg-card"
                    />
                  </div>
                </div>
              </section>

              <section className="space-y-4 border-t border-border/70 pt-5" aria-labelledby="store-location-heading">
                <div>
                  <h2 id="store-location-heading" className="text-sm font-semibold">Store address</h2>
                  <p className="mt-1 text-xs text-muted-foreground">This address appears on your billing documents.</p>
                </div>
                <div className="space-y-2">
                  <Label className="font-medium">Address <span className="text-destructive">*</span></Label>
                  <Textarea
                    value={storeForm.address}
                    onChange={e => { setStoreForm({ ...storeForm, address: e.target.value }); setStoreErrors(errors => ({ ...errors, address: '' })); }}
                    placeholder="Enter store address"
                    className="min-h-28 resize-y bg-card"
                    aria-invalid={!!storeErrors.address}
                  />
                  {storeErrors.address && <p className="text-xs text-destructive">{storeErrors.address}</p>}
                </div>
              </section>
            </CardContent>

            <CardFooter className="flex-col gap-3 border-t border-border/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-xs text-muted-foreground">Store details are applied to new billing documents.</p>
              <Button type="submit" form="store-details-form" disabled={isSaving} className="w-full sm:w-auto">
                <Save className="h-4 w-4" aria-hidden="true" />
                {isSaving ? 'Saving changes...' : 'Save changes'}
              </Button>
            </CardFooter>
          </form>
        </Card>

        <div className="space-y-5">
          <Card className="border-border/80 shadow-sm">
            <CardHeader className="p-4 sm:p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Upload className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <CardTitle className="text-base">Store logo</CardTitle>
                  <CardDescription className="mt-1">Shown on invoices and receipts.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 px-4 pb-4 sm:px-5 sm:pb-5">
              <div className="flex min-h-28 flex-col items-center gap-4 rounded-xl border border-dashed border-border bg-muted/20 p-4 sm:flex-row">
                {storeForm.logoUrl && !logoError ? (
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-border bg-background">
                    <img src={getLogoUrl(storeForm.logoUrl) || storeForm.logoUrl} alt="Store logo preview" className="h-full w-full object-cover" onError={() => setLogoError(true)} />
                  </div>
                ) : storeForm.logoUrl && logoError ? (
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-primary text-2xl font-bold text-primary-foreground">
                    {storeForm.storeName?.charAt(0)?.toUpperCase() || 'S'}
                  </div>
                ) : (
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                    <Upload className="h-7 w-7" aria-hidden="true" />
                  </div>
                )}
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-xs text-muted-foreground">PNG, JPG, or WebP</p>
                  <Input type="file" accept="image/jpeg,image/jpg,image/png,image/webp" onChange={handleFileSelect} className="h-auto cursor-pointer px-2 py-1.5 text-xs" />
                </div>
              </div>
              {storeForm.logoUrl && (
                <Button type="button" variant="destructive" size="sm" onClick={() => setRemoveLogoOpen(true)} className="w-full">
                  Remove logo
                </Button>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/80 shadow-sm">
            <CardHeader className="p-4 sm:p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <CardTitle className="text-base">Account security</CardTitle>
                  <CardDescription className="mt-1">Protect access to your billing account.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 px-4 pb-4 sm:px-5 sm:pb-5">
              <div className="rounded-xl border border-border/70 bg-muted/20 p-3">
                <div className="flex items-start gap-3">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">
                    Change your password regularly and keep it private.
                  </p>
                </div>
              </div>
              <Button type="button" variant="outline" className="w-full" onClick={() => setIsPasswordDialogOpen(true)}>
                <Lock className="h-4 w-4" aria-hidden="true" />
                Change password
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={isPasswordDialogOpen} onOpenChange={setIsPasswordDialogOpen}>
        <DialogContent className="rounded-2xl sm:max-w-md" onInteractOutside={(event) => event.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Lock className="h-4 w-4" aria-hidden="true" />
              </span>
              Change Password
            </DialogTitle>
            <DialogDescription>Update the password used to access the billing system.</DialogDescription>
          </DialogHeader>
          <form autoComplete="off" onSubmit={(event) => { event.preventDefault(); void handleChangePassword(); }} className="space-y-4">
            <div className="space-y-2">
              <Label>Current Password <span className="text-destructive">*</span></Label>
              <div className="relative">
                <Input type={showPasswords.current ? 'text' : 'password'} value={passwordForm.currentPassword} onChange={e => { setPasswordForm({ ...passwordForm, currentPassword: e.target.value }); setPasswordErrors(errors => ({ ...errors, currentPassword: '' })); }} placeholder="Enter current password" className="pr-12" aria-invalid={!!passwordErrors.currentPassword} />
                <button type="button" aria-label={showPasswords.current ? 'Hide current password' : 'Show current password'} onClick={() => setShowPasswords(value => ({ ...value, current: !value.current }))} className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {showPasswords.current ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {passwordErrors.currentPassword && <p className="text-xs text-destructive">{passwordErrors.currentPassword}</p>}
            </div>
            <div className="space-y-2">
              <Label>New Password <span className="text-destructive">*</span></Label>
              <div className="relative">
                <Input type={showPasswords.next ? 'text' : 'password'} value={passwordForm.newPassword} onChange={e => { setPasswordForm({ ...passwordForm, newPassword: e.target.value }); setPasswordErrors(errors => ({ ...errors, newPassword: '' })); }} placeholder="Minimum 6 characters" className="pr-12" aria-invalid={!!passwordErrors.newPassword} />
                <button type="button" aria-label={showPasswords.next ? 'Hide new password' : 'Show new password'} onClick={() => setShowPasswords(value => ({ ...value, next: !value.next }))} className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {showPasswords.next ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {passwordErrors.newPassword && <p className="text-xs text-destructive">{passwordErrors.newPassword}</p>}
              <p className="text-xs text-muted-foreground">Use uppercase, lowercase, numbers, and symbols.</p>
            </div>
            <div className="space-y-2">
              <Label>Confirm New Password <span className="text-destructive">*</span></Label>
              <div className="relative">
                <Input type={showPasswords.confirm ? 'text' : 'password'} value={passwordForm.confirmPassword} onChange={e => { setPasswordForm({ ...passwordForm, confirmPassword: e.target.value }); setPasswordErrors(errors => ({ ...errors, confirmPassword: '' })); }} placeholder="Confirm new password" className="pr-12" aria-invalid={!!passwordErrors.confirmPassword} />
                <button type="button" aria-label={showPasswords.confirm ? 'Hide confirmed password' : 'Show confirmed password'} onClick={() => setShowPasswords(value => ({ ...value, confirm: !value.confirm }))} className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {showPasswords.confirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {passwordErrors.confirmPassword && <p className="text-xs text-destructive">{passwordErrors.confirmPassword}</p>}
            </div>
            <DialogFooter className="flex-row justify-end gap-2 space-x-0">
              <Button type="button" variant="outline" onClick={() => setIsPasswordDialogOpen(false)} disabled={isChangingPassword}>Close</Button>
              <Button type="button" variant="outline" onClick={() => { setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' }); setPasswordErrors({}); }} disabled={isChangingPassword}>Reset</Button>
              <Button type="submit" disabled={isChangingPassword}>{isChangingPassword ? 'Changing...' : 'Change Password'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={removeLogoOpen}
        onOpenChange={setRemoveLogoOpen}
        onConfirm={() => {
          setStoreForm({ ...storeForm, logoUrl: '' });
          setRemoveLogoOpen(false);
        }}
        title="Remove Store Logo"
        description="Are you sure you want to remove the store logo?"
        confirmLabel="Remove Logo"
      />

      {/* Image Crop Dialog */}
      <ImageCropDialog
        open={showCropDialog}
        imageSrc={tempImageSrc}
        onCropComplete={handleCropComplete}
        onClose={() => setShowCropDialog(false)}
      />
    </div>
  );
}

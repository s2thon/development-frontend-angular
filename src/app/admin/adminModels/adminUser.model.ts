export interface AdminUser {
  /** Kullanıcının benzersiz ID'si */
  id: number;

  /** Kullanıcının e-posta adresi */
  email: string;

  /** Ad ve soyad */
  firstName?: string;
  lastName?: string;

  /** Kullanıcının rolleri, örn: ["USER"], ["ADMIN"] */
  roles?: string[];
  
  /** Role ID referansı */
  roleId?: number;
  
  /** Kullanıcı aktif mi (false=banlı) */
  active?: boolean;
  
  /** Kullanıcı banlı mı (active değilse true) */
  isBanned?: boolean;
  
  /** Satıcı olma talebi var mı */
  sellerRequested?: boolean;
  
  /** Satıcı onaylanmış mı */
  sellerApproved?: boolean;
}

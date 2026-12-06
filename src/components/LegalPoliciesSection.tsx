import { EditableSectionText } from './StudioCanvas';
import React from 'react';
import { STUDIO_CONFIG } from '../config/studioConfig';
import { CreditCard, FileCheck2, Lock, RotateCcw } from 'lucide-react';
import { pick4, StudioLang } from '../engine/studioTypes';

interface Props {
  lang: StudioLang;
}

export const LegalPoliciesSection: React.FC<Props> = ({ lang }) => {
  const blocks = [
    {
      icon: CreditCard,
      title: pick4(lang, '收費方式與付款管道', 'Billing & Payment Methods', 'Modes de paiement', 'お支払い方法'),
      body: pick4(lang, "客製服務依書面範圍報價，付款方式與交付時程另行確認。軟體付費方案於各產品結帳功能開放後提供，依結帳頁所列幣別、金額與使用期限付款；目前不自動續扣。", "Custom work is quoted in writing with agreed payment and delivery terms. Software plans become available through each product checkout; currency, price and access period are shown there. No automatic renewal.", "Devis écrit pour les services sur mesure. Les licences seront disponibles via les pages de paiement des produits, avec prix et durée indiqués, sans renouvellement automatique.", "受託サービスは書面見積で決済・納期を確認します。ソフトウェアは各製品の決済開始後に価格・期間を表示し、自動更新は行いません。"),
    },
    {
      icon: FileCheck2,
      title: pick4(lang, '商品交付方式與服務時程', 'Digital Delivery & Fulfillment', 'Livraison numérique', '納品方法・提供時期'),
      body: pick4(lang, "付費功能開放後，付款成功請回到原本瀏覽器分頁領取並保存授權碼；目前沒有自動寄信功能。客製專案依雙方確認的里程碑，以程式碼、部署檔或操作文件交付。", "Once checkout is available, return to the original browser tab after payment to collect and save the license key. Automated email delivery is not provided. Custom projects follow agreed milestones.", "Après paiement, revenez à l’onglet d’origine pour conserver la clé. Aucun envoi automatique par courriel. Les projets suivent les jalons convenus.", "決済後は元のタブに戻りキーを保存してください。自動メール送付はありません。受託案件は合意した工程で納品します。"),
    },
    {
      icon: RotateCcw,
      title: pick4(lang, '退費與取消政策', 'Refund & Cancellation Policy', 'Politique de remboursement', '返金・キャンセル規定'),
      body: pick4(lang, "付款前請先試用並確認方案、期間與退款條款。授權、扣款或功能異常請來信提供訂單編號，勿附卡號或證件。退款與取消依訂購時條款及適用法令處理；客製專案依書面合約辦理。", "Try the product and review access periods and refund terms before purchasing. For billing or license issues, email your order reference without card or identity documents. Refunds follow purchase terms and applicable law; custom work follows the written agreement.", "Consultez les conditions avant achat. En cas de problème, envoyez la référence de commande sans documents personnels. Remboursements selon les conditions et la loi applicable.", "購入前に期間・返金条件をご確認ください。問題は注文番号でご連絡ください。返金は購入条件・適用法令、受託は契約に従います。"),
    },
    {
      icon: Lock,
      title: pick4(lang, '隱私權保護與資料安全', 'Privacy & Client-Side Security', 'Confidentialité et sécurité', 'プライバシー・情報保護'),
      body: pick4(lang, "試算與文件資料預設在瀏覽器本機處理；付款與授權驗證會傳送必要交易及授權資料。寄送詢問信時由你的郵件服務傳送聯絡內容。PartnerPets 的連線配對會透過指定橋接服務同步互動；各產品另有自身資料處理說明。", "Calculator and document data are processed locally by default. Checkout and licensing transmit necessary transaction and license data. Inquiry email uses your mail provider. PartnerPets pairing syncs interactions through its configured bridge. Review each product’s data handling details.", "Les calculs et documents sont traités localement par défaut. Paiement et licences transmettent les données nécessaires. Le courriel utilise votre fournisseur et PartnerPets son serveur de synchronisation.", "試算と文書は原則ローカル処理です。決済・認証は必要なデータを送信し、メールはメール事業者、PartnerPets同期は設定サーバーを使用します。"),
    },
  ];

  return (
    <section id="policies" className="space-y-4 scroll-mt-20">
      <div className="border-b border-[#3D493F] pb-3">
        <span className="font-mono-spec text-[11px] uppercase tracking-widest text-[#D9B48A] font-semibold">
          {pick4(lang, '03 · 交易須知與商戶政策', '03 · Terms, Delivery, Refund & Privacy', '03 · Conditions, Livraison et Confidentialité', '03 · 決済・納品・返金・プライバシー規定')}
        </span>
        <h2 className="font-studio-serif text-xl sm:text-2xl font-bold text-[#F4F0E6] mt-0.5"><EditableSectionText field="heading">
          {pick4(lang, '透明收費、交付條款與隱私權聲明', 'Merchant Policies & Service Terms', 'Conditions générales et transparence', '商取引条件および利用規約')}
        </EditableSectionText></h2>
      </div>

      <address className="not-italic border-y border-[#3D493F] py-4 text-sm text-[#BEC5BB] space-y-1" data-merchant-contact>
        <p className="font-semibold text-[#F4F0E6]">{STUDIO_CONFIG.brandZh} · {STUDIO_CONFIG.brandEn}</p>
        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span>{pick4(lang, '客服聯絡 Email', 'Customer service email', 'Courriel du service client', 'カスタマーサポートメール')}</span>
          <a className="text-[#DBC39C] underline underline-offset-4 break-all hover:text-[#F4F0E6]" href={`mailto:${STUDIO_CONFIG.contactEmail}`}>{STUDIO_CONFIG.contactEmail}</a>
        </p>
      </address>

      <div className="grid grid-cols-1 md:grid-cols-2 border-t border-l border-[#3D493F] bg-[#1C241F]">
        {blocks.map((b) => {
          const Icon = b.icon;
          return (
            <div key={b.title} className="p-5 border-r border-b border-[#3D493F] space-y-2">
              <div className="flex items-center gap-2 text-[#DBC39C]">
                <Icon className="w-4 h-4 shrink-0" />
                <h3 className="text-sm font-bold text-[#F4F0E6]">{b.title}</h3>
              </div>
              <p className="text-xs text-[#BEC5BB] leading-relaxed">{b.body}</p>
            </div>
          );
        })}
      </div>

      <div className="p-3.5 border border-[#3D493F] bg-[#222B24]/70 text-[11.5px] text-[#BEC5BB] flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong className="text-[#F4F0E6]">
            {pick4(lang, '信用卡帳單顯示名稱說明：', 'Billing Statement Descriptor: ', 'Libellé sur relevé bancaire : ', 'カード明細表記：')}
          </strong>
          {pick4(lang, '實際扣款名稱以綠界結帳頁及發卡銀行帳單為準；有疑問請提供訂單編號聯絡工作室。', 'The payment provider checkout and bank statement show the actual billing descriptor. Contact us with your order reference if needed.', 'Le libellé réel figure sur la page de paiement et le relevé bancaire.', '実際の請求名は決済画面とカード明細で確認してください。')}
        </span>
      </div>
    </section>
  );
};

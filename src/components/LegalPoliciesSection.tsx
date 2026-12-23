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
      title: pick4(lang, "如何付款？", "How do I pay?", "Comment régler ma commande ?", "支払い方法は？"),
      body: pick4(lang, "委託開發前，雙方會先以書面確認工作範圍、費用、付款方式與交期。軟體目前暫不開放購買，沒有自動續扣。日後開放時，結帳頁會列出幣別、金額和使用期限。", "We agree on scope, cost, payment and delivery in writing before work starts. Software sales are closed. There is no automatic renewal. When sales open, checkout will show the currency, price and access period.", "Avant de commencer, nous convenons par écrit du périmètre, du prix, du paiement et des délais. Les ventes de logiciels sont fermées. Aucun renouvellement automatique. À l’ouverture, la devise, le prix et la durée seront indiqués avant paiement.", "着手前に作業範囲、金額、支払い方法と納期を書面で確認します。現在ソフトの販売は休止しており、自動更新もありません。販売開始後は決済画面に通貨、金額、利用期間を表示します。"),
    },
    {
      icon: FileCheck2,
      title: pick4(lang, "如何收到檔案或授權碼？", "How do I receive files or a license key?", "Comment recevoir les fichiers ou la clé de licence ?", "ファイルやライセンスキーの受け取り方は？"),
      body: pick4(lang, "委託開發的程式碼、部署檔或操作文件，按雙方約定的進度交付。日後開放軟體購買時，付款後請回到原分頁保存授權碼，系統不會自動寄信。", "I deliver source code, deployment files or instructions on the agreed schedule. Once software sales open, return to the original tab after payment to save your license key. It won’t arrive by email.", "Je livre le code, les fichiers de déploiement ou la documentation selon le calendrier convenu. Lorsque les ventes ouvriront, revenez à l’onglet initial après paiement pour enregistrer la clé. Elle ne sera pas envoyée par courriel.", "受託開発は合意した日程でソースコード、配信用ファイルや手順書をお渡しします。ソフトの販売開始後は決済後に元のタブでキーを保存してください。メールでの自動送信はありません。"),
    },
    {
      icon: RotateCcw,
      title: pick4(lang, "如何取消或申請退費？", "How do I cancel or request a refund?", "Comment annuler ou demander un remboursement ?", "キャンセルや返金はどうすればいいですか？"),
      body: pick4(lang, "委託開發的取消與退費依書面合約辦理。軟體購買開放後，請先試用並確認期限與退費條款。若遇到扣款、授權或使用問題，請來信附上訂單編號，別附卡號或證件。退費及取消依訂購時的條款與適用法令辦理。", "The written agreement covers cancellations and refunds for custom work. Once sales open, try the software and check the access period and refund terms first. For billing, license or technical issues, email your order number. Leave out card numbers and identity documents. Purchase terms and applicable law govern cancellations and refunds.", "Pour les commandes sur mesure, consultez votre contrat. Avant d’acheter un logiciel, essayez-le et vérifiez la durée et les modalités de remboursement. En cas de souci, envoyez le numéro de commande, sans numéro de carte ni pièce d’identité. Les conditions de vente et la loi applicable régissent les annulations et les remboursements.", "受託開発は書面の契約に従います。ソフト購入前に試用し、期間と返金条件をご確認ください。決済や認証、動作の不具合は注文番号を添えてご連絡ください。カード番号や身分証は不要です。返金・キャンセルには購入時の条件と適用法令が適用されます。"),
    },
    {
      icon: Lock,
      title: pick4(lang, "哪些資料會送出？", "What data leaves my device?", "Quelles données sont transmises ?", "どのデータが送信されますか？"),
      body: pick4(lang, "試算和文件預設在你的瀏覽器處理。寄信時，郵件服務商會傳送信件內容。付款或驗證授權時，系統會傳送必要的交易或授權資料。PartnerPets 配對後會透過指定的橋接服務同步互動。各項工具的資料用途請見各自的隱私說明。", "Calculations and documents stay in your browser by default. Your email provider sends inquiries. Payment and license checks send the details needed for each transaction. Paired PartnerPets devices use the configured bridge to sync interactions. Each product explains its own data use.", "Par défaut, votre navigateur traite les calculs et les documents. Votre messagerie transmet les demandes. Le paiement et la vérification de licence nécessitent certaines données de transaction. PartnerPets synchronise les interactions via la passerelle choisie. Consultez la notice de chaque produit.", "計算や書類の処理は原則ブラウザ内で行います。問い合わせはメール事業者を通して送信します。決済と認証には必要な取引・ライセンス情報を送信します。PartnerPets は指定した中継サービスでやり取りを同期します。詳細は各製品の説明をご覧ください。"),
    },
  ];

  return (
    <section id="policies" className="space-y-4 scroll-mt-20">
      <div className="border-b border-[#3D493F] pb-3">
        <span className="font-mono-spec text-[11px] uppercase tracking-widest text-[#D9B48A] font-semibold">
          {pick4(lang, "03 · 服務條款", "03 · Terms", "03 · Conditions", "03 · 利用規約")}
        </span>
        <h2 className="font-studio-serif text-xl sm:text-2xl font-bold text-[#F4F0E6] mt-0.5"><EditableSectionText field="heading">
          {pick4(lang, "付款、交付、退費與隱私", "Payment, delivery, refunds and privacy", "Paiement, livraison, remboursement et confidentialité", "お支払い・納品・返金・プライバシー")}
        </EditableSectionText></h2>
      </div>

      <address className="not-italic border-y border-[#3D493F] py-4 text-sm text-[#BEC5BB] space-y-1" data-merchant-contact>
        <p className="font-semibold text-[#F4F0E6]">{STUDIO_CONFIG.brandZh} · {STUDIO_CONFIG.brandEn}</p>
        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span>{pick4(lang, "聯絡信箱", "Email", "Courriel", "メール")}</span>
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
          <strong className="block text-[#F4F0E6] mb-1">
            {pick4(lang, "信用卡帳單上的名稱", "Name on your card statement", "Libellé sur le relevé", "カード明細の表記")}
          </strong>
          {pick4(lang, "請比對綠界結帳頁和銀行帳單。有疑問時，來信附上訂單編號即可。", "Check the name on the ECPay checkout page and your bank statement. Email your order number if you have a question.", "Vérifiez le libellé sur la page de paiement ECPay et sur votre relevé. En cas de doute, envoyez votre numéro de commande par courriel.", "ECPayの決済画面とカード明細をご確認ください。ご不明な点は注文番号を添えてご連絡ください。")}
        </span>
      </div>
    </section>
  );
};

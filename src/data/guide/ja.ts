import type {GuideSection} from './types';

export const GUIDE_SECTIONS_JA: GuideSection[] = [
  {
    id: 'about',
    number: '01',
    shortTitle: '概要',
    title: 'TaleBound について',
    intro:
      'TaleBound は、プログラミング不要でブラウザ上にてインタラクティブなビジュアルノベルや分岐ストーリーを作成できるローカルファーストの制作スタジオです。',
    diagram: 'workflow',
    diagramCaption: '5ステップの制作フロー：ビジュアル設計・メインメニュー・シーン編集・概要・書き出し。',
    cards: [
      {
        id: 'about-what',
        title: 'TaleBound とは？',
        summary: '脚本・イラスト・音楽を、そのまま自分の端末で遊べるWebノベルへ。',
        paragraphs: [
          'ビジュアルノベルは、背景・立ち絵・メッセージウィンドウ・音楽・選択肢を組み合わせて進める物語形式です。',
          '編集はすべてブラウザ内で完結し、アカウント登録やサーバーアップロードは不要です。プロジェクトと素材は IndexedDB に保存されます。',
        ],
        bullets: [
          '対象：ライター、イラストレーター、学生、ゲームジャム参加者、個人開発者。',
          'ジャンル：ミステリー、ホラー、SF、ドラマ、コメディ、教材シナリオなど。',
          'クラウド同期は非搭載のため、バックアップは .talebound.zip で手動保存します。',
        ],
      },
      {
        id: 'about-core-features',
        title: '主な機能と構成',
        summary: '現在動作するすべての機能は5つのステップに集約されています。',
        bullets: [
          '1. ビジュアル設計：解像度とアスペクト比（一元管理）、フォント、枠線・透明度、専用カラーピッカー、タイプ音・速度。',
          '2. メインメニュー：タイトル、背景、BGM、スプラッシュ、ボタンデザイン、クレジット、X/Y/Z レイアウト編集。',
          '3. シーン編集：シーン管理、会話、多言語翻訳、A→B 移動、15種アルゴリズムの Dither Lab。',
          '4. 概要と状態：構成数・素材・警告の確認。',
          '5. プレビューと書出し：フル再生テスト、単一 HTML、ZIP、PWA パッケージ。',
        ],
        callouts: [
          {
            tone: 'info',
            title: '対象範囲の注記',
            text: '書き出しは単一 HTML・ZIP・PWA の3種類のみです。個別の「CDNベース HTML」出力、クラウドアカウント、メニュー内の「部屋（ルーム）」編集機能は実装されていません。',
          },
        ],
      },
    ],
  },
  {
    id: 'getting-started',
    number: '02',
    shortTitle: 'はじめに',
    title: 'はじめての使い方',
    intro: '画面構成を把握し、最初のプロジェクトを安全に進めましょう。',
    targetStep: 1,
    cards: [
      {
        id: 'gs-workspace',
        title: '作業エリアとヘッダー',
        summary: 'バックアップ、ガイド、App Identity (PWA)、言語・テーマ切替を上部から操作できます。',
        bullets: [
          'ステップ移動：データを失わず 1〜5 を自由に行き来できます。',
          'ライブプレビュー：変更が即時反映（解像度表示は読み取り専用）。',
          '上部メニュー：.talebound.zip / .json の入出力、新規作成、全画面切替。',
        ],
      },
      {
        id: 'gs-first-project',
        title: 'おすすめの作成順',
        summary: '空の状態からプレイ可能になるまでの5ステップです。',
        steps: [
          'ステップ1（ビジュアル設計）：解像度（初期値 1280×720, 16:9）、フォント、色、タイプ演出を決めます。',
          'ステップ2（メインメニュー）：タイトル・副題・背景・BGMを設定します。',
          'ステップ3（シーン編集）：最初のシーン、会話、キャラクター、選択肢を追加します。',
          'ステップ4（概要と状態）：素材不足やリンク切れを確認します。',
          'ステップ5（プレビューと書出し）：最後までテストして書き出します。',
        ],
      },
      {
        id: 'gs-reopen',
        title: '保存とバックアップ',
        summary: 'ブラウザデータ消去に備え、外部ファイルを残しましょう。',
        bullets: [
          '.talebound.zip：設定とすべての画像・音声を含む完全バックアップ。',
          '.json：構成データのみ（素材は含みません）。',
          '複数タブ保護：別タブで更新されると古いタブの自動保存をロックします。',
        ],
      },
    ],
  },
  {
    id: 'visual-design',
    number: '03',
    shortTitle: 'ビジュアル',
    title: 'ビジュアル設計とテーマ',
    intro: 'ステップ1は解像度・アスペクト比・フォント・会話枠・色・タイプ演出を一元管理する唯一の場所です。',
    targetStep: 1,
    cards: [
      {
        id: 'vd-resolution',
        title: '解像度とアスペクト比（一元管理）',
        summary: 'プレビューも書き出しも、すべてステップ1の設定を参照します。',
        bullets: [
          '1280 × 720 (16:9) — 標準横画面。',
          '1600 × 900 (16:9) — 高精細横画面。',
          '1920 × 1080 (16:9) — フルHD横画面。',
          '1080 × 1920 (9:16) — スマホ縦画面。',
          '1024 × 768 (4:3) — レトロ標準。',
        ],
        callouts: [
          {
            tone: 'info',
            text: 'ステップ2・3・5の解像度表示は読み取り専用です。従来のジャンルテンプレートカードは廃止されました。',
          },
        ],
      },
      {
        id: 'vd-typography-box',
        title: 'フォント・枠線・不透明度',
        summary: '11種のフォントと5種の枠線スタイルを組み合わせて調整できます。',
        bullets: [
          'フォント：Pixelify Sans、Silkscreen、Courier Prime、Cormorant Garamond、Lora、Bricolage Grotesque、Nunito、Plus Jakarta Sans、JetBrains Mono、Chakra Petch、Noto Sans。',
          '枠線：Pixel Stepped、Double Frame、Thin Solid、Rounded Soft、Minimal Flat。',
        ],
      },
      {
        id: 'vd-color-picker',
        title: '専用カラーピッカー',
        summary: 'OS依存ではなく、TaleBound統一のダークテーマカラーピッカーを使用します。',
        bullets: [
          'HEX / RGB / HSL の表示と直接入力に対応。',
          '色相・彩度・明度スライダーとプリセットパレットを搭載。',
          '変更前後の色を並べて比較でき、「適用」「キャンセル」を明確に分離。',
          'スマホ・タブレット・PCすべてで快適に操作可能。',
        ],
      },
      {
        id: 'vd-typewriter',
        title: 'タイプ音と表示速度',
        summary: '文字送りのテンポと効果音を設定します。',
        bullets: [
          '効果音：なし、クラシックタイプライター、ソフトキーボード、レトロ8ビット。',
          '速度：遅い(60ms)、標準(34ms)、速い(16ms)＋微調整スライダー。',
        ],
      },
    ],
  },
  {
    id: 'main-menu',
    number: '04',
    shortTitle: 'メニュー',
    title: 'メインメニュー設計',
    intro: 'ステップ2でタイトル画面、背景、音楽、ボタン、クレジット、X/Y/Z配置を編集します。',
    targetStep: 2,
    diagram: 'coords',
    diagramCaption: 'レイアウト編集：9点アンカー、X/Y (% / px / center)、Zレイヤー (-100〜+100)。',
    cards: [
      {
        id: 'mm-identity',
        title: 'タイトル・背景・BGM・スプラッシュ',
        summary: 'ゲームの第一印象を整えます。',
        bullets: [
          'タイトル／副題はゲーム言語に対応。',
          '背景はドラッグ＆ドロップや Dither Lab 加工が可能。',
          'BGMはプレイヤーの初回操作後に再生されます。',
          '任意の起動スプラッシュ画像と表示時間。',
        ],
      },
      {
        id: 'mm-buttons',
        title: 'ボタン構成とクレジット',
        summary: '組み込みボタンやクレジット文言を設定します。',
        bullets: [
          '項目：開始・続きから・最初から・ロード・セーブ・ギャラリー・設定・クレジット・終了。',
          '揃え・枠線・配色を専用カラーピッカーで調整。',
        ],
        callouts: [
          {
            tone: 'info',
            text: 'メインメニューに個別の「部屋（ルーム）」編集機能はありません。キャラクター配置用のロケーションはステップ3にあります。',
          },
        ],
      },
      {
        id: 'mm-layout-editor',
        title: 'ビジュアル配置編集（X/Y/Z・ルーラー・整列）',
        summary: 'ドラッグ操作と数値指定の両方で正確に配置できます。',
        bullets: [
          '9点アンカー、単位 % / px / center、Zレイヤー -100〜+100。',
          'ルーラー、ガイド、グリッドスナップ（8/10/16/20/25/40/50 px）。',
          '複数整列、ロック、表示切替、元に戻す/やり直す（40段階）、PC/タブレット/スマホ表示確認。',
        ],
      },
    ],
  },
  {
    id: 'scene-editor',
    number: '05',
    shortTitle: 'シーン編集',
    title: 'シーンエディタ',
    intro: 'シーン作成、背景・音声設定、翻訳、キャラクターのA→B移動を行います。',
    targetStep: 3,
    cards: [
      {
        id: 'se-scenes',
        title: 'シーン管理と多言語対応',
        summary: '一本道から分岐ツリーまで柔軟に構築できます。',
        bullets: [
          '追加・複製・並べ替え・削除に対応。',
          '選択肢から直接「子シーン」を作成可能。',
          '言語切替UIはボタンまたはドロップダウンから選択。',
        ],
      },
      {
        id: 'se-media-audio',
        title: '背景・音声・Dither Lab',
        summary: '画像の質感加工とBGM制御をスタジオ内で行えます。',
        bullets: [
          '音声：継続・カスタム指定・無音。',
          'ピクセルアート設定でドットを鮮明に維持。',
          '15種のディザアルゴリズムとレトロパレット（1-bit, Game Boy, CGA, C64）。',
        ],
      },
      {
        id: 'se-characters',
        title: 'キャラクター配置と A→B 移動テスト',
        summary: '立ち絵の入退場・移動をリアルタイムで確認できます。',
        bullets: [
          '組み込み配置（左・中央・右・手前・奥・画面外）およびカスタム位置。',
          'A/B地点のクリック指定、with-scene / before-dialogue、反転 auto / normal / flipped。',
          '再生・停止ボタンで動きを即時テスト。',
        ],
      },
    ],
  },
  {
    id: 'branching',
    number: '06',
    shortTitle: '分岐・選択',
    title: 'ストーリー分岐と選択肢',
    intro: '選択肢のリンクと変数条件で動的な物語を作ります。',
    targetStep: 3,
    diagram: 'branching',
    diagramCaption: '空欄でなく、変数条件を満たした選択肢のみプレイヤーに表示されます。',
    cards: [
      {
        id: 'br-choices',
        title: '選択肢とリンク',
        summary: '書き出し前に未接続リンクを自動検出します。',
        bullets: [
          '既存シーンへのリンク、または新規子シーンの生成。',
          'ラベルが空、または条件未満の選択肢は自動的に非表示。',
        ],
      },
      {
        id: 'br-variables',
        title: '変数と条件分岐',
        summary: 'スクリプト不要でフラグやスコアを管理できます。',
        bullets: [
          '操作：set、add、toggle、clear。',
          '比較：truthy、eq、neq、gt、gte、lt、lte。',
        ],
        exampleLabel: '例',
        exampleText: '鍵を拾う選択肢で "has_key" を true にし、扉シーンの選択肢に truthy 条件を設定します。',
        code: `effect:   { variable: "has_key", op: "set", value: true }
condition:{ variable: "has_key", operator: "truthy" }`,
      },
    ],
  },
  {
    id: 'media',
    number: '07',
    shortTitle: '素材管理',
    title: 'メディア・ファイル管理',
    intro: '対応形式、実サイズ上限、セキュリティ・最適化仕様です。',
    cards: [
      {
        id: 'md-formats',
        title: '対応形式と安全性',
        summary: '安全なラスター画像と標準Web音声のみ受け付けます。',
        bullets: [
          '画像：PNG、JPEG、WebP、GIF、AVIF。',
          '音声：MP3、OGG、WAV、M4A、AAC、FLAC、WebM。',
          'SVG / SVGZ / HTML / XHTML / XML は安全のため拒否されます。',
          '対応画像の EXIF/GPS/XMP/IPTC メタデータを除去。',
        ],
      },
      {
        id: 'md-limits',
        title: '容量上限',
        summary: '安定動作のための実際のしきい値です。',
        bullets: [
          '画像1枚：最大 25 MB。音声1本：最大 50 MB（WAV 3 MB以上で警告）。',
          '1プロジェクトあたり最大 1,500 ファイル。',
          '単一 HTML は生素材 40 MB超で警告（ZIP推奨）。',
          'アニメGIF・ピクセルアートは縮小しません。',
        ],
      },
    ],
  },
  {
    id: 'save-system',
    number: '08',
    shortTitle: 'セーブ',
    title: 'セーブシステム',
    intro: 'スタジオの自動保存と、ゲームのプレイヤーセーブは別管理です。',
    diagram: 'save-slots',
    diagramCaption: 'ゲーム別 IndexedDB：スロット0（自動）＋スロット1〜6（手動）。',
    cards: [
      {
        id: 'sv-player',
        title: 'プレイヤースロット',
        summary: 'スタジオ内再生と書き出し版で同じ仕組みが動作します。',
        bullets: [
          '手動6スロット（1〜6）＋自動1スロット（0）。',
          'シーン・会話位置・変数・日時を保存。',
        ],
        callouts: [
          {
            tone: 'warning',
            text: 'セーブはブラウザローカルです。サイトデータ消去や別ドメイン・別端末では引き継がれません。',
          },
        ],
      },
      {
        id: 'sv-studio',
        title: 'スタジオ自動保存',
        summary: 'IndexedDB への自動保存とタブ競合ロックを備えます。',
        bullets: [
          '他タブで更新された場合、古いタブは自動保存を停止して上書きを防ぎます。',
          '移行時は .talebound.zip を利用してください。',
        ],
      },
    ],
  },
  {
    id: 'preview-test',
    number: '09',
    shortTitle: 'テスト',
    title: 'プレビューとテスト',
    intro: '公開前にデザイン・分岐・音声・セーブを確認します。',
    targetStep: 5,
    cards: [
      {
        id: 'pt-live',
        title: 'ライブ確認とステップ4概要',
        summary: '変更をすぐ確認し、全体の整合性を点検できます。',
        bullets: [
          '色・フォント・枠線・背景が即時反映。',
          'ステップ4でシーン数・素材数・警告を確認。',
        ],
      },
      {
        id: 'pt-player',
        title: 'フルプレイヤーと事前チェック',
        summary: '書き出しと同じエンジンで再生テストできます。',
        steps: [
          'ステップ5からゲームを起動。',
          'メニュー・音量・文字速度・分岐を検証。',
          '手動セーブ後にロード／続きからを確認。',
          'Preflight 警告があれば修正。',
        ],
      },
    ],
  },
  {
    id: 'export',
    number: '10',
    shortTitle: '書き出し',
    title: '書き出し形式',
    intro: '単一 HTML・ZIP・PWA の3形式に対応しています。',
    targetStep: 5,
    diagram: 'export-modes',
    diagramCaption: '対応する3形式。個別の「CDNベースHTML」出力はありません。',
    cards: [
      {
        id: 'ex-modes',
        title: 'HTML / ZIP / PWA の違い',
        summary: '容量や公開先に合う形式を選んでください。',
        bullets: [
          '単一 HTML (single-html)：全素材を Base64 埋込み。40 MB超は ZIP 推奨。',
          'ZIP (zip-package)：index.html＋assets/。itch.io や Web サーバーに最適。',
          'PWA (pwa-package)：manifest.webmanifest・sw.js・任意の offline.html・アイコン付き。',
        ],
      },
      {
        id: 'ex-offline-fonts',
        title: '完全オフラインと Google Fonts',
        summary: 'offlineStrict で外部フォント通信の有無を切り替えます。',
        bullets: [
          'オフ（初期値）：Google Fonts を読込み、未接続時はシステムフォントへフォールバック。',
          'オン（offlineStrict / offlineStrictFonts）：Google Fonts を削除し外部通信ゼロで動作。',
        ],
      },
    ],
  },
  {
    id: 'pwa',
    number: '11',
    shortTitle: 'PWA',
    title: 'PWA 準備と App Identity',
    intro: 'メタデータ・アイコン・キャッシュを設定し、アプリとしてインストール可能にします。',
    targetStep: 5,
    diagram: 'pwa-layers',
    diagramCaption: 'PWAの3層：App Identity・manifest.webmanifest・sw.js。',
    cards: [
      {
        id: 'pwa-identity',
        title: 'App Identity の項目',
        summary: 'ヘッダーまたはステップ5の PWA カードから開けます。',
        bullets: [
          'アプリ名（最大80）、短縮名（最大30、推奨12以下）、説明（最大500）、作者（最大120）。',
          'テーマ色・背景色（専用カラーピッカー）。',
          '表示モード：standalone / fullscreen / minimal-ui / browser。向き：any / landscape / portrait。',
          'カテゴリ選択欄は UI から削除されています。',
        ],
      },
      {
        id: 'pwa-icons',
        title: 'アイコン・スプラッシュ（9枠）',
        summary: '必須3枠を用意するとインストール要件を満たします（maskable は安全領域80%）。',
        bullets: [
          '必須：favicon (64×64)、icon-192 (192×192)、icon-512 (512×512)。',
          '任意：favicon-16/32/48、apple-touch-icon (180×180)、maskableIcon (512×512)、splashImage (1080×1920)。',
        ],
      },
      {
        id: 'pwa-profiles',
        title: 'プロファイル・HTTPS・キャッシュ',
        summary: 'Service Worker には HTTPS または localhost が必要です。',
        bullets: [
          '3種：standalone (40MB)、offline-ready (80MB＋オフラインフォント)、zip-package（インストール案内オフ）。',
          'file:// 直開きでは Service Worker は動作しません。',
          '更新時は cacheVersion を上げてください。',
        ],
      },
    ],
  },
  {
    id: 'troubleshooting',
    number: '12',
    shortTitle: 'トラブル',
    title: 'トラブルシューティング',
    intro: 'よくある問題と対処法です。',
    cards: [
      {
        id: 'ts-project-media',
        title: 'プロジェクト・画像・音声',
        summary: '形式・参照・自動再生制限を確認してください。',
        bullets: [
          '開けない：有効な .talebound.zip / .json か確認（SVG/XMLは拒否）。',
          '画像が出ない：ステップ4や Preflight の不足警告を確認し再登録。',
          '音が出ない：画面を一度クリックし、MP3/OGG を使用。',
        ],
      },
      {
        id: 'ts-scenes-saves',
        title: 'リンク切れ・会話停止・セーブ',
        summary: 'ステップ3と Preflight で確認します。',
        bullets: [
          '選択肢が出ない：遷移先の削除、空ラベル、変数名不一致を確認。',
          '会話が進まない：before-dialogue やループ設定を確認。',
          'セーブが読めない：localhost または HTTPS 環境でテスト。',
        ],
      },
      {
        id: 'ts-export-pwa-mobile',
        title: 'HTML・PWA・スマホ表示',
        summary: '公開前の最終チェックです。',
        bullets: [
          'HTMLが重すぎる：生素材 40 MB超なら ZIP に切替。',
          'PWAインストール不可：HTTPS・192/512アイコン・ルート配置を確認。',
          'スマホ崩れ：ステップ1の比率とレイアウト編集のスマホプレビューを確認。',
        ],
      },
    ],
  },
  {
    id: 'best-practices',
    number: '13',
    shortTitle: 'コツ',
    title: 'ヒントとベストプラクティス',
    intro: '軽快で読みやすい作品を作るための実践ポイントです。',
    cards: [
      {
        id: 'bp-planning',
        title: '構成と素材最適化',
        summary: '整理された素材は制作も再生も快適にします。',
        bullets: [
          '最初にステップ1で解像度を決めてから素材を作成。',
          '透過立ち絵は PNG/WebP、背景は WebP/JPEG、BGMは MP3/OGG。',
          '節目に日付付き .talebound.zip を保管。',
        ],
      },
      {
        id: 'bp-ux-qa',
        title: '可読性・変数・テスト',
        summary: '初見プレイヤーの目線で通して確認しましょう。',
        bullets: [
          '会話枠と文字色のコントラストを十分に確保。',
          '変数名は短く一貫した英数字（例：has_key, trust_score）。',
          'PCとスマホの両幅を確認し、完全オフライン配布では offlineStrict を有効化。',
        ],
      },
    ],
  },
];

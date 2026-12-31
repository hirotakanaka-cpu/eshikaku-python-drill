// 勉強計画（週ごとのテーマ）。日ごとの問題は js/daily/YYYY-MM-DD.js に1日1ファイルで足す
window.PLAN = [
  { week: 1, from: '2026-12-14', to: '2026-12-20', title: '現状チェックと数学的基礎', topics: '確率・統計、最尤推定、エントロピー、KL' },
  { week: 2, from: '2026-12-21', to: '2026-12-27', title: '機械学習の基礎', topics: '過学習、回帰、SVM、決定木、k近傍法、k-means、主成分分析、評価指標', pair: 'k-means と k近傍法' },
  { week: 3, from: '2026-12-28', to: '2027-01-03', title: '順伝播型ネットワークと誤差逆伝播', topics: '活性化関数、損失関数、計算グラフ、逆伝播' },
  { week: 4, from: '2027-01-04', to: '2027-01-10', title: '最適化・正則化', topics: 'SGD〜Adam、初期値、L1・L2、Dropout、正規化、畳み込みの出力サイズ', pair: 'SGD・Momentum・AdaGrad・Adam ／ BN と LN' },
  { week: 5, from: '2027-01-11', to: '2027-01-17', title: 'CNNと画像系の応用', topics: '畳み込みの計算、im2col、VGG・ResNet、物体検出、セグメンテーション', pair: 'ResNet・GoogLeNet・Vision Transformer' },
  { week: 6, from: '2027-01-18', to: '2027-01-24', title: 'RNNとTransformer', topics: 'LSTM、GRU、勾配消失、Seq2Seq、Attention、位置エンコーディング' },
  { week: 7, from: '2027-01-25', to: '2027-01-31', title: '深層学習の応用', topics: '自然言語処理、生成モデル、強化学習、転移学習、距離学習、説明性', pair: 'VAE と GAN ／ DQN と方策勾配' },
  { week: 8, from: '2027-02-01', to: '2027-02-07', title: '開発・運用環境と模擬試験1回目', topics: '量子化、蒸留、プルーニング、分散処理、GPU、コンテナ' },
  { week: 9, from: '2027-02-08', to: '2027-02-14', title: '模擬試験2回目と弱点の集中復習', topics: '重点は機械学習と深層学習の基礎。TensorFlowのコード問題も確認' },
  { week: 10, from: '2027-02-15', to: '2027-02-21', title: '総復習', topics: '間違えた問題、公式と用語の見直し' }
];
window.DAILY = [];

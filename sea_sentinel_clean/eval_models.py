import pandas as pd
import numpy as np
from xgboost import XGBClassifier
from sklearn.metrics import (classification_report, confusion_matrix,
                              accuracy_score, f1_score, precision_score,
                              recall_score, roc_auc_score)
from sklearn.model_selection import StratifiedKFold, train_test_split

df = pd.read_csv('buoy_enhanced_dataset.csv')

# ── WAKENET ───────────────────────────────────────────────────────────────
wake_features = ['accel_x','accel_y','accel_z','wave_height','distance_m']
X_w = df[wake_features].values
y_w = df['wake_class'].values

# 80/20 stratified split – evaluate on unseen test set
X_w_tr, X_w_te, y_w_tr, y_w_te = train_test_split(
    X_w, y_w, test_size=0.20, random_state=42, stratify=y_w)

wake_model = XGBClassifier(n_estimators=120, max_depth=5, learning_rate=0.08,
                            subsample=0.8, colsample_bytree=0.8,
                            eval_metric='mlogloss', random_state=42, n_jobs=-1)
wake_model.fit(X_w_tr, y_w_tr)
y_w_pred = wake_model.predict(X_w_te)

print('='*60)
print('WAKENET — Classification Report (Test Set 20%)')
print('='*60)
print(classification_report(y_w_te, y_w_pred,
      target_names=['Normal','Boat Wake','Debris','Sensor Noise'], digits=4))
print('Confusion Matrix (rows=Actual, cols=Predicted):')
print('               Normal  BoatWake  Debris  SensorNoise')
cm_w = confusion_matrix(y_w_te, y_w_pred)
labels = ['Normal', 'BoatWake', 'Debris', 'SnsNoise']
for i, row in enumerate(cm_w):
    print(f'  {labels[i]:10s}  {row}')
print()
print(f'Accuracy  : {accuracy_score(y_w_te, y_w_pred)*100:.2f}%')
print(f'Macro F1  : {f1_score(y_w_te, y_w_pred, average="macro"):.4f}')
print(f'Weighted F1: {f1_score(y_w_te, y_w_pred, average="weighted"):.4f}')
print()

# 5-fold CV on full dataset
skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
cv_accs = []
for train_idx, val_idx in skf.split(X_w, y_w):
    m = XGBClassifier(n_estimators=120, max_depth=5, learning_rate=0.08,
                      subsample=0.8, colsample_bytree=0.8,
                      eval_metric='mlogloss', random_state=42, n_jobs=-1)
    m.fit(X_w[train_idx], y_w[train_idx])
    cv_accs.append(accuracy_score(y_w[val_idx], m.predict(X_w[val_idx])))
print(f'5-Fold CV Accuracy: {np.mean(cv_accs)*100:.2f}% (+/- {np.std(cv_accs)*100:.2f}%)')
print()
print('Class Distribution (full dataset):')
unique, counts = np.unique(y_w, return_counts=True)
for u, c in zip(unique, counts):
    names = {0:'Normal', 1:'Boat Wake', 2:'Debris', 3:'Sensor Noise'}
    print(f'  {names[u]}: {c} samples ({c/len(y_w)*100:.1f}%)')

print()
print('WakeNet Feature Importance (F-score):')
for feat, imp in sorted(zip(wake_features, wake_model.feature_importances_), key=lambda x: -x[1]):
    print(f'  {feat:15s}: {imp:.4f}  ({imp*100:.1f}%)')

# ── FUSIONNET ─────────────────────────────────────────────────────────────
print()
print('='*60)
print('FUSIONNET — Classification Report (Test Set 20%)')
print('='*60)
fusion_features = ['accel_x','accel_y','accel_z','wave_height','distance_m',
                   'speed','rssi','snr','latitude','longitude']
X_f = df[fusion_features].values
y_f = df['boundary_status'].values

# 80/20 stratified split
X_f_tr, X_f_te, y_f_tr, y_f_te = train_test_split(
    X_f, y_f, test_size=0.20, random_state=42, stratify=y_f)

# Use scale_pos_weight to handle class imbalance gracefully
ratio = (y_f_tr == 0).sum() / max((y_f_tr == 1).sum(), 1)
fusion_model = XGBClassifier(n_estimators=120, max_depth=5, learning_rate=0.08,
                              subsample=0.8, colsample_bytree=0.8,
                              eval_metric='logloss', random_state=42, n_jobs=-1,
                              scale_pos_weight=ratio)
fusion_model.fit(X_f_tr, y_f_tr)
y_f_pred = fusion_model.predict(X_f_te)
y_f_prob = fusion_model.predict_proba(X_f_te)[:,1]

print(classification_report(y_f_te, y_f_pred,
      target_names=['Normal','Violation'], digits=4))
print('Confusion Matrix (rows=Actual, cols=Predicted):')
cm_f = confusion_matrix(y_f_te, y_f_pred)
labels_f = ['Normal  ', 'Violation']
for i, row in enumerate(cm_f):
    print(f'  {labels_f[i]}  {row}')
print()
print(f'Accuracy  : {accuracy_score(y_f_te, y_f_pred)*100:.2f}%')
print(f'ROC-AUC   : {roc_auc_score(y_f_te, y_f_prob):.4f}')
print(f'Macro F1  : {f1_score(y_f_te, y_f_pred, average="macro"):.4f}')
print(f'Weighted F1: {f1_score(y_f_te, y_f_pred, average="weighted"):.4f}')
print()

cv_accs_f = []
for train_idx, val_idx in skf.split(X_f, y_f):
    m = XGBClassifier(n_estimators=120, max_depth=5, learning_rate=0.08,
                      subsample=0.8, colsample_bytree=0.8,
                      eval_metric='logloss', random_state=42, n_jobs=-1,
                      scale_pos_weight=ratio)
    m.fit(X_f[train_idx], y_f[train_idx])
    cv_accs_f.append(accuracy_score(y_f[val_idx], m.predict(X_f[val_idx])))
print(f'5-Fold CV Accuracy: {np.mean(cv_accs_f)*100:.2f}% (+/- {np.std(cv_accs_f)*100:.2f}%)')
print()
print('Class Distribution (full dataset):')
unique_f, counts_f = np.unique(y_f, return_counts=True)
for u, c in zip(unique_f, counts_f):
    names_f = {0:'Normal', 1:'Violation'}
    print(f'  {names_f[u]}: {c} samples ({c/len(y_f)*100:.1f}%)')
print()
print('FusionNet Feature Importance (F-score):')
for feat, imp in sorted(zip(fusion_features, fusion_model.feature_importances_), key=lambda x: -x[1]):
    print(f'  {feat:15s}: {imp:.4f}  ({imp*100:.1f}%)')

print()
print('DONE')

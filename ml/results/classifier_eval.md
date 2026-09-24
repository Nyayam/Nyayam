# Classifier test-set reports

## keyword_rules

```
                  precision    recall  f1-score   support

 consumer_refund      0.938     0.714     0.811        21
   salary_unpaid      0.824     0.700     0.757        20
  tenant_deposit      0.789     0.789     0.789        19
     cyber_fraud      1.000     0.368     0.538        19
police_complaint      1.000     0.600     0.750        20
    out_of_scope      0.544     0.925     0.685        40

        accuracy                          0.719       139
       macro avg      0.849     0.683     0.722       139
    weighted avg      0.805     0.719     0.718       139
```

## tfidf_word_lr

```
                  precision    recall  f1-score   support

 consumer_refund      0.905     0.905     0.905        21
   salary_unpaid      0.826     0.950     0.884        20
  tenant_deposit      0.818     0.947     0.878        19
     cyber_fraud      0.737     0.737     0.737        19
police_complaint      0.652     0.750     0.698        20
    out_of_scope      0.903     0.700     0.789        40

        accuracy                          0.813       139
       macro avg      0.807     0.831     0.815       139
    weighted avg      0.822     0.813     0.812       139
```

## tfidf_wordchar_lr

```
                  precision    recall  f1-score   support

 consumer_refund      1.000     0.905     0.950        21
   salary_unpaid      0.800     1.000     0.889        20
  tenant_deposit      0.857     0.947     0.900        19
     cyber_fraud      0.789     0.789     0.789        19
police_complaint      0.941     0.800     0.865        20
    out_of_scope      0.921     0.875     0.897        40

        accuracy                          0.885       139
       macro avg      0.885     0.886     0.882       139
    weighted avg      0.892     0.885     0.885       139
```

## tfidf_wordchar_svm

```
                  precision    recall  f1-score   support

 consumer_refund      1.000     0.952     0.976        21
   salary_unpaid      0.800     1.000     0.889        20
  tenant_deposit      0.900     0.947     0.923        19
     cyber_fraud      0.800     0.842     0.821        19
police_complaint      0.833     0.750     0.789        20
    out_of_scope      0.917     0.825     0.868        40

        accuracy                          0.878       139
       macro avg      0.875     0.886     0.878       139
    weighted avg      0.882     0.878     0.877       139
```

## emb_e5small_lr

```
                  precision    recall  f1-score   support

 consumer_refund      1.000     0.952     0.976        21
   salary_unpaid      0.900     0.900     0.900        20
  tenant_deposit      0.864     1.000     0.927        19
     cyber_fraud      1.000     0.947     0.973        19
police_complaint      0.947     0.900     0.923        20
    out_of_scope      0.925     0.925     0.925        40

        accuracy                          0.935       139
       macro avg      0.939     0.937     0.937       139
    weighted avg      0.938     0.935     0.936       139
```

## emb_mpnet_multi_lr

```
                  precision    recall  f1-score   support

 consumer_refund      0.952     0.952     0.952        21
   salary_unpaid      0.826     0.950     0.884        20
  tenant_deposit      0.857     0.947     0.900        19
     cyber_fraud      0.800     0.842     0.821        19
police_complaint      0.947     0.900     0.923        20
    out_of_scope      0.914     0.800     0.853        40

        accuracy                          0.885       139
       macro avg      0.883     0.899     0.889       139
    weighted avg      0.889     0.885     0.885       139
```

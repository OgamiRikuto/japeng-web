JapEng は、日本語と英語のどちらでも同じ構文構造で書けるプログラミング言語です。左の目次から読みたい章を選んで進められます。

# 第1章: 標準出力
## 画面に文字を出力する
標準出力は`println`と`print`があります。
`println`は改行付きで出力します。
```je 例1: Hello World
"Hello World".println;
```
`print`は改行しません。
```je 例2: HelloWorld
"Hello".print;
"World".print;
```
```quiz 練習1: 文字列表示
@lang: en
@expect: Hello JapEng
Hello JapEngと改行付きで出力してください
---
```


# 第2章: 変数宣言と代入
## 2.1 宣言と代入の構文
型は後置で宣言します。
代入は`=`です。
```syntax
// 変数宣言
*変数名*: *クラス名*;
// 代入
*変数名* = *値*;
// 初期化付き変数宣言
*変数名*: *クラス名* = *値*;
```
```je 例
x: Integer;
x = 10;
y: Integer = 20;
// 値を確認
x.println;
y.println;
```
## 2.2 基本的な型
JapEngで使用可能な基本的な型とデフォルトの初期値を紹介します。
|種類|クラス名|初期値|
|---|---|---|
|整数|`Integer`|0|
|小数|`Float`|0.0|
|文字列|`String`| |
|真偽値|`Boolean`|false|
|リスト|`List<Type>`|[ ]|
|10進数|`Decimal`|0.0|
|分数|`Fraction`|0/0|
それぞれの初期値を実際に確認してみましょう。
```je 初期値の確認
str: String; str.println;
bool: Boolean; bool.println;
arr: List<Integer>; arr.println;
dec: Decimal; dec.println;
```
```quiz 練習2 変数宣言
@lang: en
@expect: 0\n0
@hint: IntegerとFloatを代入なしで宣言して出力してみよう。
整数と小数の初期値を自分で確認しよう。
---
```
> **ポイント:** リストのリテラルは`L[]`で記述します。
> ```je リストの初期化
> arr: List<Integer> = L[1, 2, 3];
> arr.println;
> ```
> 気になったら実際に確かめてみましょう。
>
> また、Fractionの初期値の宣言は第9章にて解説します。
# 第3章: 演算子
## 3.1 基本的な演算子
JapEngの基本的な演算子を紹介します。
|種類|演算子|
|---|---|
|加算|`+`|
|減算|`-`|
|乗算|`*`|
|除算|`/`|
|剰余算|`%`|
|等価比較|`==`|
|非等価比較|`!=`|
|より大きいか|`>`|
|未満|`<`|
|以上|`>=`|
|以下|`<=`|
それぞれ計算してみましょう。
```je 演算子
x: Integer = 10;
y: Integer = 3;
//計算
"{x + y}".println; // 13
"{x - y}".println; // 7
"{x * y}".println; // 30
"{x / y}".println; // 3
"{x % y}".println; // 1

// 文字列の結合
("Hello" + "JapEng").println;

// 比較
"{x == y}".println; // false
"{x != y}".println; // true
"{x > y}".println;  // true
"{x < y}".println;  // false
"{x >= y}".println; // true
"{x <= y}".println; // false
```
> **ポイント:** 
> `Integer`(整数)同士の割り算(`/`)は小数点以下が切り捨てられます。
> 小数の結果が欲しい場合は`Float`か`Decimal`を使用します。

> **注意:** `Integer`と`Float`、`String`と`Integer`のように異なる型同士を直接計算、比較することはできません。
> ```je 異なる型同士の計算
> x: Integer = 10;
> y: Float = 3.0;
> "{x + y}".println;
> ```

> **コラム:文字列補間** 
> 文字列の中で`{}`を使用すると、その中に書いた変数や計算が実行されて文字列に埋め込まれます(文字列補間)。
> ```je 文字列補間例
> "10 + 20 = {10 + 20}".println;
> ```

> **コラム: 演算子の優先順位一覧**
> 紹介していない演算子も含めて、優先順位を紹介します。
> 上から順に優先順位が高いです。
> | 優先度 | 演算子 | 説明 |
> |---|---|---|
> | 高 | `()` `.` `[]` | 括弧・メソッド呼び出し・添字アクセス |
> | ↑ | `-` `!` `~` | 単項演算子（符号反転・論理否定・ビット反転） |
> | | `*` `/` `%` | 乗算・除算・剰余 |
> | | `+` `-` | 加算・減算 |
> | | `<<` `>>` | ビットシフト |
> | | `&` | ビットAND |
> | | `^` | ビットXOR |
> | | `\|` | ビットOR |
> | | `<` `>` `<=` `>=` | 大小比較 |
> | | `==` `!=` | 等値比較 |
> | | `and` | 論理AND（かつ） |
> | ↓ | `or` | 論理OR（または） |
> | 低 | `=` `+=` `-=` `*=` `/=` `%=` `&=` `\|=` `^=` `<<=` `>>=` | 代入・複合代入 |
# 第4章: 条件分岐
## 4.1 if・elif・else による分岐
条件によって処理を分岐させるには`if`・`elif`・`else`を使用します。
```syntax
if (*boolean*) [
    *処理*
]
elif (*boolean*) [
    *処理*
]
else [
    *処理*
];
```
実際に条件分岐を書いて確かめてみましょう。
```je 条件分岐の例
score: Integer = 75;

if (score >= 80) [
    "優".println;
]
elif (score >= 60) [
    "良".println;
]
else [
    "可".println;
];
```
```quiz 練習3: 条件分岐
@lang: en
@expect: 成人
@hint: age >= 20 のときに "成人".println; を実行しよう。
変数 age が20以上なら「成人」、そうでなければ「未成年」と改行付きで出力してください。
---
age: Integer = 20;
```

# 第5章: 繰り返し
## 5.1 定数回ループ
整数の数値または整数型の変数に対して`repeat`を呼び出すことで、指定した回数だけ処理を繰り返すことができます。
```syntax
*整数値*.repeat [
    arg *カウンタ変数*: Integer;
    *処理*
];
```
後述するブロックの書き方と同様に引数を記述することで、現在のループ回数を表すカウンタ変数を定義できます（0から始まります）。
```je カウンタ変数の挙動
5.repeat [
    arg i: Integer;
    "{i}回目のループ".println;
];
```
## 5.2 条件付きループ
条件式が`true`の間、処理を繰り返します。
```syntax
repeat (*boolean*) [
    arg *カウンタ変数*: Integer;
    *処理*
];
```
定数回ループと同様に、省略可能なカウンタ変数を定義できます。
```je 条件付きループの例
count: Integer = 1;
repeat (count <= 3) [
    arg i: Integer;
    "index={i}, count={count}".println;
    count += 1;
];
```
## 5.3 イテレータループ
コレクションの要素を先頭から順に取り出して処理します。
```syntax
*コレクション*.each [
    arg *カウンタ変数*: Integer, *要素変数*: *型名*;
    *処理*
];
```
要素を受け取る変数に加えて、同様にカウンタ変数を定義することも可能です（カウンタ単体での定義はできません）。
```je リストの走査
fruits: List<String> = L["りんご", "みかん", "ぶどう"];

// 要素のみ受け取る場合
fruits.each [
    arg item: String;
    item.println;
];

// カウンタと要素の両方を受け取る場合
fruits.each [
    arg i: Integer, item: String;
    "{i}: {item}".println;
];
```
> **ポイント:** `each`は`List`だけでなく`String`（1文字ずつ取り出し）でも使用できます。

> **コラム: イテラブルについて**
> `each`のように要素を順番に取り出せる性質（インターフェース）を持つオブジェクトを**イテラブル（Iterable）**と呼びます。
> JapEngでは`List`や`String`などがイテラブルに対応しており、同じ構文で要素を走査できます。

## 5.4 break と continue
ループの途中で処理を抜けたい場合は`break;`、現在の周をスキップして次の周へ進みたい場合は`continue;`が使えます。
```je break と continue の例
10.repeat [
    arg i: Integer;
    if (i == 2) [ continue; ];
    if (i == 5) [ break; ];
    i.println;
];
```
```quiz 練習4: 定数回ループ
@lang: en
@expect: 0\n1\n2
@hint: 3.repeat [ arg i: Integer; i.println; ]; のように書いてみよう。
repeatを使って 0, 1, 2 を1行ずつ順番に出力してください。
---
```

# 第6章: 関数
## 6.1 関数定義
関数の定義も他の変数と同様に行います。
```syntax
*変数名*: Function = *ブロック*;
```
## 6.2 ブロック
`[ ]`で囲まれたものをJapEngでは**ブロック**と呼びます。
JapEngではブロックの先頭に引数と返り値の型を記述します（不要な場合は省略できます）。
```syntax
// 引数のみ持つブロック
[
    arg *引数リスト*;
    *処理*
]
// 返り値のみ持つブロック
[
    ret *型リスト*;
    *処理*
]
// 引数と返り値を持つブロック
[
    arg *引数リスト*;
    ret *型リスト*;
    *処理*
]
```
引数も返り値も複数ある場合はコンマ（`,`）区切りで記述します。
`arg`節・`ret`節の後ろに処理のかたまりを記述します。
> **ポイント:** 複数の返り値を持つ関数に関しては第12章で詳しく解説します。

```je 関数定義の例
sayHello: Function = [
    "Hello JapEng!".println;
];
sayHello();
```
## 6.3 関数の呼び出し
定義した関数は、関数名の後ろに`()`を付けて呼び出します。
```syntax
// 返り値を受け取らない呼び出し
*関数名*(*引数*);
// 返り値を受け取る呼び出し
*変数名* = *関数名*(*引数*);
```
```je 関数の定義と呼び出し
add: Function = [
    arg rhs: Integer, lhs: Integer;
    ret Integer;
    return rhs + lhs;
];

result: Integer = add(10, 20);
result.println;
```
```quiz 練習5: 関数の呼び出し
@lang: en
@expect: 15
@hint: add(7, 8) の結果を println で出力しよう。
2つの整数を足す関数 add を呼び出して、7 と 8 の合計を出力してください。
---
add: Function = [
    arg rhs: Integer, lhs: Integer;
    ret Integer;
    return rhs + lhs;
];
```
## 6.4 デフォルト引数
引数にはデフォルトの値を設定でき、関数呼び出し時にはその値を使用する際、引数を省略できるようになります。
```syntax
*関数名*: Function = [
    arg *変数名*: *型名* = *リテラル*;
    *処理*
];
```
> **注意:** 引数を複数書く場合、デフォルト引数は**必ず右側から**順に書きます。左側にデフォルト引数があり、右側に通常の引数がある書き方はエラーになります。
> ```je
> // エラーになる例
> fn: Function = [
>     arg x: Integer = 1, y: Integer;
> ];
> ```

実際にデフォルト引数の動きを確認してみましょう。
```je デフォルト引数の使い方
greet: Function = [
    arg name: String, title: String = "さん";
    "{name}{title}、こんにちは！".println;
];

greet("田中");
greet("佐藤", "先生");
```
## 6.5 ジェネリック関数
関数にジェネリクス（型パラメータ）を設定できます。
```syntax
*関数名*<*型パラメータ*>: Function = [
    *処理*
];
```
ブロック内でこの型名を用いることができ、値が渡されたときに実際の型が決定します。
```je ジェネリック関数の例
add<Type>: Function = [
    arg rhs: Type, lhs: Type;
    ret Type;
    return rhs + lhs;
];

result: Integer = add(10, 20);
str: String = add("Hello, ", "World!");
result.println;
str.println;
```
> **注意:** ジェネリクスの型パラメータ名は必ずクラス名と同様に、**1文字目を大文字**で記述してください。
> ```je
> // 正しい例（大文字始まり）
> add<Type>: Function = [];
> // エラーになる例（小文字始まり）
> add<type>: Function = [];
> ```

> **コラム: 高階関数**
> JapEngでは関数自体を関数の引数に受け取ったり、関数を返り値として返したりすることが可能です。
> 関数型のシグネチャは次のように記述します。
> ```syntax
> *変数名*: Function(*引数型リスト*; *返り値型リスト*);
> ```
>
> **関数を引数として受け取る例**
> ```je 関数を引数に受け取る例
> applyTwice: Function = [
>     arg fn: Function(Integer; Integer), x: Integer;
>     ret Integer;
>     return fn(fn(x));
> ];
>
> inc: Function = [
>     arg n: Integer;
>     ret Integer;
>     return n + 1;
> ];
>
> applyTwice(inc, 10).println;
> ```
>
> **関数を返り値として返す例**
> ```je 関数を返り値として返す例
> makeAdder: Function = [
>     arg base: Integer;
>     ret Function(Integer; Integer);
>     return [
>         arg x: Integer;
>         ret Integer;
>         return base + x;
>     ];
> ];
>
> add5: Function(Integer; Integer) = makeAdder(5);
> add5(10).println;
> ```

# 第7章: リスト
## 7.1 リストの基本メソッド
リスト（`List`）に対して使用できる代表的なメソッドを紹介します。
|メソッド名|引数|説明|
|---|---|---|
|`push`|*値*: `Type`|リストの末尾に要素を追加する|
|`get`|*添字*: `Integer`|指定した位置（0始まり）の要素を取得する|
|`set`|*添字*: `Integer`, *値*: `Type`|指定した位置の要素を上書きする|
|`swap`|*添字1*: `Integer`, *添字2*: `Integer`|2つの位置の要素を入れ替える|
|`length`|なし|リストの要素数を取得する|
|`map`|*関数*: `Function`|各要素に関数を適用した新しいリストを作る|

それぞれのメソッドを実際に使ってみましょう。
```je リスト操作の例
nums: List<Integer> = L[10, 20];
nums.push(30);
nums.set(1, 99);
nums.swap(0, 2);

"要素数: {nums.length}".println;
"先頭要素: {nums.get(0)}".println;

doubled: List<Integer> = nums.map [
    arg n: Integer;
    ret Integer;
    return n * 2;
];
doubled.println;
```
> **ポイント:** ここまでで紹介した機能だけでも、かなりのプログラムが書けるようになっています。
> これ以降の章では、知っていると記述が楽になる便利機能や、本来はクラス定義と組み合わせて使うものの`.je`単体でも利用できる機能を紹介していきます。

# 第8章: switch-case文
## 8.1 switch-case文の構文と使い方
条件分岐が多い場合は`switch-case`文を使うとスッキリ記述できます。
```syntax
switch (*値*) [
    case (*値1*) [
        *処理*
    ]
    case (*値2*, *値3*) [
        *処理*
    ]
    default () [
        *処理*
    ];
];
```
コンマ区切りで複数の値を1つの`case`にまとめることもできます。
```je switch-case文の例
day: Integer = 6;

switch (day) [
    case (1, 2, 3, 4, 5) [
        "平日です".println;
    ]
    case (6, 7) [
        "休日です".println;
    ]
    default () [
        "不正な値です".println;
    ];
];
```

# 第9章: インスタンス生成
## 9.1 クラスのインスタンス化
この体験サイトでは主に`Fraction`（分数型）くらいでしか使用しませんが、クラス名に`()`を付けた初期値を与えることでオブジェクトをインスタンス化できます。
```syntax
*変数名*: *クラス名* = *クラス名*(*引数*);
```
実際に`Fraction`のインスタンスを生成して計算してみましょう。
```je Fractionのインスタンス生成
frac: Fraction = Fraction(1, 3); // 分子、分母を与えている
frac.toString.println;

frac2: Fraction = Fraction(1, 2);
"{frac + frac2}".println;
```
> **注意:** 括弧内に渡す引数の数や型はオブジェクトごとに決まっています。

# 第10章: 型推論
## 10.1 Autoによる型推論
変数宣言時に型の代わりに`Auto`を指定することで、型の推論を行えます。
```syntax
*変数名*: Auto = *リテラル*;
```
型推論を行った場合、値が代入されたタイミングでその変数の型が決定します。
```je 型推論の例
x: Auto = 10;     x.println;
y: Auto = 10.0;   y.println;

frac: Auto = Fraction(1, 3);
frac.toString.println;
```
> **注意:** 型推論によって決定された型も通常の変数と同じように厳密にチェックされます。
> 上の例で`x`は`Integer`、`y`は`Float`に推論されるため、第3章の注意点と同様に異なる型同士を直接計算することはできません。
> ```je 型推論後の異なる型同士の計算（エラーになる例）
> x: Auto = 10;
> y: Auto = 10.0;
> "{x + y}".println;
> ```

# 第11章: 複数宣言・代入
## 11.1 複数変数の同時宣言・代入
型が同じ場合、複数の変数をコンマ区切りで1行で宣言・代入が可能です。
```syntax
*変数名1*, *変数名2*: *クラス名* = *値1*, *値2*;
```
第10章の型推論（`Auto`）を用いることで、異なる型でも同時に宣言・代入が可能です。
```je 複数宣言・代入の例
a, b, c: Integer = 1, 2, 3;
s1, s2: String = "Hello, ", "JapEng!";
"{a}, {b}, {c}".println;
"{s1 + s2}".println;

// 型推論を用いると異なる型でも同時に宣言・代入できる
x, y, z: Auto = 10, "Hello", Fraction(1, 3);
"{x}, {y}, {z}".println;
```

# 第12章: 複数リターンと受け取り
## 12.1 複数の返り値を持つ関数
第6.2節で少し解説した複数リターンの関数は、`ret`節と`return`文にコンマ区切りで複数記述します。
```syntax
*関数名*: Function = [
    ret *型1*, *型2*;
    return *値1*, *値2*;
];
```
この関数の返り値を受け取る際は、型推論（`Auto`）を使用して複数変数で受け取ります。
```je 複数リターンの例
example: Function = [
    ret Integer, String;
    return 10, "Hello";
];

a, b: Auto = example();
"{a}, {b}".println;
```

# 第13章: モジュール利用
## 13.1 importによるモジュール読み込み
組み込みクラスとは異なり、`import`を使って明示的に使用することを示すことで利用できるクラスがあります。
```syntax
import *クラス名*;
```
現状この環境で使用できるクラス一覧は以下の通りです。
- `Queue`（キュー）
- `Random`（乱数生成）

ここでは`Queue`の使い方を紹介します。
```je Queueの使い方
import Queue;

q: Queue<Integer> = Queue<Integer>(16);
q.push(10);
q.push(20);
q.pop.println;
```

# 第14章: スタティックなフィールド・メソッドの使い方
## 14.1 スタティックメンバの呼び出し
インスタンスを生成せず、クラス名をレシーバーとしてメッセージを送信して使うフィールドやメソッドもあります。
```syntax
*クラス名*.*フィールド名*
*クラス名*.*メソッド名*(*引数*)
```
ここでは`Random`の使い方を確認してみましょう。
```je Randomの使い方
import Random;

r: Integer = Random.randint(1, 100);
"乱数: {r}".println;
```

CORE_DIR  = ../japeng
EMCC     ?= emcc

EMCFLAGS  = -Wall -O2 \
            -I$(CORE_DIR)/common/include \
            -I$(CORE_DIR)/compiler/include \
            -I$(CORE_DIR)/compiler/parser/include \
            -I$(CORE_DIR)/compiler/parser/src \
            -I$(CORE_DIR)/compiler/src \
            -I$(CORE_DIR)/vm/include

EMLDFLAGS = -O2 \
            -s WASM=1 \
            -s MODULARIZE=1 \
            -s EXPORT_NAME="createJapEng" \
            -s ALLOW_MEMORY_GROWTH=1 \
            -s EXPORTED_FUNCTIONS='["_init_runtime", "_run_code", "_malloc", "_free"]' \
            -s EXPORTED_RUNTIME_METHODS='["ccall", "cwrap", "UTF8ToString", "FS"]' \
            --preload-file $(CORE_DIR)/lib@lib

WEB_SRCS  = web-main.c web_compiler.c web_vm.c \
            $(wildcard $(CORE_DIR)/common/src/*.c) \
            $(filter-out $(CORE_DIR)/compiler/src/compiler-main.c, $(wildcard $(CORE_DIR)/compiler/src/*.c)) \
            $(filter-out $(CORE_DIR)/compiler/parser/src/parser-main.c, $(wildcard $(CORE_DIR)/compiler/parser/src/*.c)) \
            $(wildcard $(CORE_DIR)/vm/src/*.c) \
            $(wildcard $(CORE_DIR)/vm/src/builtin_functions/builtin/*.c) \
            $(wildcard $(CORE_DIR)/vm/src/builtin_functions/std/*.c)

all: web

web:
	@mkdir -p web_dist/wasm
	$(EMCC) $(EMCFLAGS) $(WEB_SRCS) -o web_dist/wasm/japeng.js $(EMLDFLAGS)
	@if [ -f assets/JapEng.svg ]; then cp assets/JapEng.svg web_dist/; fi

clean:
	@rm -f web_dist/wasm/japeng.js web_dist/wasm/japeng.wasm web_dist/wasm/japeng.data

.PHONY: all web clean

#导入所需模块：random 用于生成随机数，curses 用于终端界面操作，os 用于文件路径处理。
import random
import curses
import os
#定义分数记录文件的路径
SCORE_FILE = os.path.join(os.path.dirname(__file__), 'snake_score.txt')

def load_scores():
    scores = []
    if os.path.exists(SCORE_FILE):
        with open(SCORE_FILE, 'r', encoding='utf-8') as f:
            for line in f:
                if ',' in line:
                    name, sc = line.strip().split(',', 1)
                    scores.append((name, int(sc)))
    return scores

def save_score(name, score):
    with open(SCORE_FILE, 'a', encoding='utf-8') as f:
        f.write(f"{name},{score}\n")

def clear_scores():
    if os.path.exists(SCORE_FILE):
        os.remove(SCORE_FILE)


def draw_scores(stdscr, sw):
    scores = load_scores()
    stdscr.addstr(4, sw//2-8, "历史分数:")
    for i, (n, s) in enumerate(sorted(scores, key=lambda x: -x[1])[:5]):
        stdscr.addstr(5+i, sw//2-8, f"{n}: {s}")

def menu(stdscr):
    curses.curs_set(0)
    sh, sw = stdscr.getmaxyx()
    stdscr.clear()
    stdscr.addstr(2, sw//2-8, "请选择模式:")
    stdscr.addstr(4, sw//2-8, "1. 单人模式（多红豆+蓝豆）")
    stdscr.addstr(5, sw//2-8, "2. 双人对战模式（WASD+方向键）")
    stdscr.addstr(7, sw//2-8, "按d删除所有分数")
    draw_scores(stdscr, sw)
    stdscr.refresh()
    while True:
        k = stdscr.getch()
        if k in (ord('1'), ord('2')):
            return chr(k)
        if k in (ord('d'), ord('D')):
            clear_scores()
            stdscr.addstr(12, sw//2-8, "分数已清空，任意键继续")
            stdscr.refresh()
            stdscr.getch()
            stdscr.clear()
            stdscr.addstr(2, sw//2-8, "请选择模式:")
            stdscr.addstr(4, sw//2-8, "1. 单人模式（多红豆+蓝豆）")
            stdscr.addstr(5, sw//2-8, "2. 双人对战模式（WASD+方向键）")
            stdscr.addstr(7, sw//2-8, "按d删除所有分数")
            draw_scores(stdscr, sw)
            stdscr.refresh()

def get_name(stdscr, sw, prompt):
    stdscr.addstr(2, sw//2-8, prompt)
    curses.echo()
    name = stdscr.getstr(2, sw//2+4, 16).decode('utf-8')
    curses.noecho()
    return name

def single_mode(stdscr):
    sh, sw = stdscr.getmaxyx()
    stdscr.clear()
    name = get_name(stdscr, sw, "请输入昵称: ")
    # 初始化
    w = curses.newwin(sh, sw, 0, 0)
    w.keypad(1)
    w.timeout(100)
    snk_x = sw//4
    snk_y = sh//2
    snake = [
        [snk_y, snk_x],
        [snk_y, snk_x-1],
        [snk_y, snk_x-2]
    ]
    # 多个红豆和4个蓝豆（可动）
    red_beans = []
    while len(red_beans) < 3:
        pos = [random.randint(1, sh-2), random.randint(1, sw-2)]
        if pos not in snake and pos not in red_beans:
            red_beans.append(pos)
    # 2个蓝豆上下动，2个蓝豆左右动
    blue = []
    blue_dir = []
    for i in range(2):
        b = [random.randint(1, sh-2), random.randint(1, sw-2)]
        while b in snake or b in red_beans or b in blue:
            b = [random.randint(1, sh-2), random.randint(1, sw-2)]
        blue.append(b)
        blue_dir.append(1)  # 1下-1上
    for i in range(2):
        b = [random.randint(1, sh-2), random.randint(1, sw-2)]
        while b in snake or b in red_beans or b in blue:
            b = [random.randint(1, sh-2), random.randint(1, sw-2)]
        blue.append(b)
        blue_dir.append(1)  # 1右-1左
    key = curses.KEY_RIGHT
    score = 0
    while True:
        next_key = w.getch()
        if next_key == 27:
            break
        key = key if next_key == -1 else next_key
        y = snake[0][0]
        x = snake[0][1]
        if key == curses.KEY_DOWN:
            y += 1
        if key == curses.KEY_UP:
            y -= 1
        if key == curses.KEY_LEFT:
            x -= 1
        if key == curses.KEY_RIGHT:
            x += 1
        new_head = [y, x]
        # 蓝豆移动
        for i in range(4):
            if i < 2:
                blue[i][0] += blue_dir[i]
                if blue[i][0] <= 0 or blue[i][0] >= sh-1:
                    blue_dir[i] *= -1
                    blue[i][0] += blue_dir[i]*2
            else:
                blue[i][1] += blue_dir[i]
                if blue[i][1] <= 0 or blue[i][1] >= sw-1:
                    blue_dir[i] *= -1
                    blue[i][1] += blue_dir[i]*2
        # 撞墙或撞自己
        if y < 0 or y >= sh or x < 0 or x >= sw or new_head in snake:
            break
        # 只有蛇头碰到蓝豆才死
            if any(seg in blue for seg in snake):
            break
        snake.insert(0, new_head)
        # 吃红豆加分并刷新
        if new_head in red_beans:
            score += 1
            red_beans.remove(new_head)
            while True:
                pos = [random.randint(1, sh-2), random.randint(1, sw-2)]
                if pos not in snake and pos not in red_beans and pos not in blue:
                    red_beans.append(pos)
                    break
        else:
            tail = snake.pop()
            w.addch(tail[0], tail[1], ' ')
        # 画蛇
        w.clear()
        for b in red_beans:
            w.addch(b[0], b[1], 'O')
        for b in blue:
            w.addch(b[0], b[1], 'X')
        for s in snake:
            w.addch(s[0], s[1], '#')
        w.addstr(0, 2, f"分数: {score}  ESC退出 红豆O 蓝豆X(会动)")
    curses.endwin()
    print(f"Game Over! {name} 的分数: {score}")
    if score > 0:
        save_score(name, score)

def double_mode(stdscr):
    sh, sw = stdscr.getmaxyx()
    stdscr.clear()
    stdscr.addstr(2, sw//2-8, "玩家1请输入昵称: ")
    curses.echo()
    name1 = stdscr.getstr(2, sw//2+8, 16).decode('utf-8')
    stdscr.addstr(3, sw//2-8, "玩家2请输入昵称: ")
    name2 = stdscr.getstr(3, sw//2+8, 16).decode('utf-8')
    curses.noecho()
    w = curses.newwin(sh, sw, 0, 0)
    w.keypad(1)
    w.timeout(100)
    # 两条蛇
    snake1 = [[sh//2, sw//4],[sh//2, sw//4-1],[sh//2, sw//4-2]]
    snake2 = [[sh//2, sw*3//4],[sh//2, sw*3//4+1],[sh//2, sw*3//4+2]]
    dir1 = curses.KEY_RIGHT
    dir2 = curses.KEY_LEFT
    # 多个红豆
    beans = []
    while len(beans) < 5:
        pos = [random.randint(1, sh-2), random.randint(1, sw-2)]
        if pos not in snake1 and pos not in snake2 and pos not in beans:
            beans.append(pos)
    score1 = 0
    score2 = 0
    while True:
        next_key = w.getch()
        if next_key == 27:
            break
        # 控制方向
        if next_key in [ord('w'), ord('W')] and dir1 != curses.KEY_DOWN:
            dir1 = curses.KEY_UP
        elif next_key in [ord('s'), ord('S')] and dir1 != curses.KEY_UP:
            dir1 = curses.KEY_DOWN
        elif next_key in [ord('a'), ord('A')] and dir1 != curses.KEY_RIGHT:
            dir1 = curses.KEY_LEFT
        elif next_key in [ord('d'), ord('D')] and dir1 != curses.KEY_LEFT:
            dir1 = curses.KEY_RIGHT
        elif next_key == curses.KEY_UP and dir2 != curses.KEY_DOWN:
            dir2 = curses.KEY_UP
        elif next_key == curses.KEY_DOWN and dir2 != curses.KEY_UP:
            dir2 = curses.KEY_DOWN
        elif next_key == curses.KEY_LEFT and dir2 != curses.KEY_RIGHT:
            dir2 = curses.KEY_LEFT
        elif next_key == curses.KEY_RIGHT and dir2 != curses.KEY_LEFT:
            dir2 = curses.KEY_RIGHT
        # 玩家1移动
        y1, x1 = snake1[0]
        if dir1 == curses.KEY_DOWN:
            y1 += 1
        if dir1 == curses.KEY_UP:
            y1 -= 1
        if dir1 == curses.KEY_LEFT:
            x1 -= 1
        if dir1 == curses.KEY_RIGHT:
            x1 += 1
        new_head1 = [y1, x1]
        # 玩家2移动
        y2, x2 = snake2[0]
        if dir2 == curses.KEY_DOWN:
            y2 += 1
        if dir2 == curses.KEY_UP:
            y2 -= 1
        if dir2 == curses.KEY_LEFT:
            x2 -= 1
        if dir2 == curses.KEY_RIGHT:
            x2 += 1
        new_head2 = [y2, x2]
        # 死亡判定
        lose1 = (y1 < 0 or y1 >= sh or x1 < 0 or x1 >= sw or new_head1 in snake1 or new_head1 in snake2)
        lose2 = (y2 < 0 or y2 >= sh or x2 < 0 or x2 >= sw or new_head2 in snake2 or new_head2 in snake1)
        # 头碰对方身体
        if new_head1 == new_head2:
            break
        if lose1 and lose2:
            winner = None
            break
        elif lose1:
            winner = 2
            break
        elif lose2:
            winner = 1
            break
        # 吃豆
        ate1 = new_head1 in beans
        ate2 = new_head2 in beans
        snake1.insert(0, new_head1)
        snake2.insert(0, new_head2)
        if ate1:
            score1 += 1
            beans.remove(new_head1)
            # 刷新一个新豆
            while True:
                pos = [random.randint(1, sh-2), random.randint(1, sw-2)]
                if pos not in snake1 and pos not in snake2 and pos not in beans:
                    beans.append(pos)
                    break
        else:
            tail1 = snake1.pop()
            w.addch(tail1[0], tail1[1], ' ')
        if ate2:
            score2 += 1
            beans.remove(new_head2)
            # 刷新一个新豆
            while True:
                pos = [random.randint(1, sh-2), random.randint(1, sw-2)]
                if pos not in snake1 and pos not in snake2 and pos not in beans:
                    beans.append(pos)
                    break
        else:
            tail2 = snake2.pop()
            w.addch(tail2[0], tail2[1], ' ')
        # 画面
        w.clear()
        for b in beans:
            w.addch(b[0], b[1], 'O')
        for s in snake1:
            w.addch(s[0], s[1], '#')
        for s in snake2:
            w.addch(s[0], s[1], '*')
        w.addstr(0, 2, f"{name1}分数:{score1}  {name2}分数:{score2}  ESC退出 红豆O")
    curses.endwin()
    if 'winner' in locals():
        if winner == 1:
            print(f"{name1} 获胜! 分数: {score1}")
            if score1 > 0:
                save_score(name1, score1)
        elif winner == 2:
            print(f"{name2} 获胜! 分数: {score2}")
            if score2 > 0:
                save_score(name2, score2)
        else:
            print("平局！")

def main(stdscr):
    mode = menu(stdscr)
    if mode == '1':
        single_mode(stdscr)
    else:
        double_mode(stdscr)

if __name__ == '__main__':
    curses.wrapper(main)
